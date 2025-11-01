-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Create enum for user industries
create type industry_type as enum (
  'technology',
  'finance',
  'marketing',
  'consulting',
  'real_estate',
  'healthcare',
  'education',
  'retail',
  'manufacturing',
  'hospitality',
  'construction',
  'agriculture',
  'media',
  'legal',
  'other'
);

-- Create enum for Slovenian cities
create type city_type as enum (
  'ljubljana',
  'maribor',
  'celje',
  'kranj',
  'velenje',
  'koper',
  'novo_mesto',
  'ptuj',
  'kamnik',
  'trbovlje',
  'jesenice',
  'nova_gorica',
  'domzale',
  'škofja_loka',
  'izola',
  'piran',
  'bled',
  'postojna',
  'murska_sobota',
  'slovenj_gradec'
);

-- Create profiles table (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text not null,
  industry industry_type not null,
  base_city city_type not null,
  linkedin_url text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.profiles enable row level security;

-- Profiles policies
create policy "Public profiles are viewable by everyone"
  on profiles for select
  using (true);

create policy "Users can insert their own profile"
  on profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on profiles for update
  using (auth.uid() = id);

-- Create restaurants table
create table public.restaurants (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  city city_type not null,
  address text not null,
  phone text,
  email text,
  description text,
  price_range text,
  cuisine_type text,
  capacity integer,
  rating numeric(3,2),
  image_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.restaurants enable row level security;

create policy "Restaurants are viewable by everyone"
  on restaurants for select
  using (true);

-- Create posts table (availability announcements)
create table public.posts (
  id uuid default uuid_generate_v4() primary key,
  author_id uuid references public.profiles(id) on delete cascade not null,
  city city_type not null,
  meeting_date date not null,
  meeting_time time,
  description text,
  selected_restaurant_id uuid references public.restaurants(id),
  max_participants integer default 10,
  status text default 'active' check (status in ('active', 'confirmed', 'completed', 'cancelled')),
  reservation_email_sent boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.posts enable row level security;

create policy "Posts are viewable by everyone"
  on posts for select
  using (true);

create policy "Users can create posts"
  on posts for insert
  with check (auth.uid() = author_id);

create policy "Users can update own posts"
  on posts for update
  using (auth.uid() = author_id);

-- Create participants table (who's joining)
create table public.participants (
  id uuid default uuid_generate_v4() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  status text default 'confirmed' check (status in ('confirmed', 'cancelled')),
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(post_id, user_id)
);

alter table public.participants enable row level security;

create policy "Participants are viewable by everyone"
  on participants for select
  using (true);

create policy "Users can join posts"
  on participants for insert
  with check (auth.uid() = user_id);

create policy "Users can update own participation"
  on participants for update
  using (auth.uid() = user_id);

create policy "Users can delete own participation"
  on participants for delete
  using (auth.uid() = user_id);

-- Create messages table (chat between participants)
create table public.messages (
  id uuid default uuid_generate_v4() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.messages enable row level security;

create policy "Messages viewable by post participants"
  on messages for select
  using (
    exists (
      select 1 from participants
      where participants.post_id = messages.post_id
      and participants.user_id = auth.uid()
      and participants.status = 'confirmed'
    )
    or
    exists (
      select 1 from posts
      where posts.id = messages.post_id
      and posts.author_id = auth.uid()
    )
  );

create policy "Participants can send messages"
  on messages for insert
  with check (
    auth.uid() = sender_id
    and (
      exists (
        select 1 from participants
        where participants.post_id = messages.post_id
        and participants.user_id = auth.uid()
        and participants.status = 'confirmed'
      )
      or
      exists (
        select 1 from posts
        where posts.id = messages.post_id
        and posts.author_id = auth.uid()
      )
    )
  );

-- Create notifications table
create table public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  post_id uuid references public.posts(id) on delete cascade,
  type text not null check (type in ('new_post', 'new_participant', 'new_message', 'reservation_confirmed')),
  title text not null,
  message text not null,
  read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notifications enable row level security;

create policy "Users can view own notifications"
  on notifications for select
  using (auth.uid() = user_id);

create policy "Users can update own notifications"
  on notifications for update
  using (auth.uid() = user_id);

-- Create function to notify users in same city
create or replace function notify_city_users()
returns trigger as $$
begin
  insert into notifications (user_id, post_id, type, title, message)
  select
    p.id,
    new.id,
    'new_post',
    'Nova objava v vašem mestu',
    (select full_name from profiles where id = new.author_id) || ' bo v mestu ' || new.city || ' dne ' || new.meeting_date
  from profiles p
  where p.base_city = new.city
  and p.id != new.author_id;

  return new;
end;
$$ language plpgsql security definer;

-- Create trigger for new posts
create trigger on_post_created
  after insert on posts
  for each row
  execute function notify_city_users();

-- Create function to notify post author of new participants
create or replace function notify_new_participant()
returns trigger as $$
begin
  -- Notify post author
  insert into notifications (user_id, post_id, type, title, message)
  select
    posts.author_id,
    new.post_id,
    'new_participant',
    'Nov udeleženec',
    (select full_name from profiles where id = new.user_id) || ' se je pridružil vašemu srečanju'
  from posts
  where posts.id = new.post_id;

  return new;
end;
$$ language plpgsql security definer;

-- Create trigger for new participants
create trigger on_participant_joined
  after insert on participants
  for each row
  execute function notify_new_participant();

-- Create indexes for performance
create index profiles_base_city_idx on profiles(base_city);
create index posts_city_idx on posts(city);
create index posts_meeting_date_idx on posts(meeting_date);
create index posts_status_idx on posts(status);
create index participants_post_id_idx on participants(post_id);
create index participants_user_id_idx on participants(user_id);
create index messages_post_id_idx on messages(post_id);
create index notifications_user_id_idx on notifications(user_id);
create index notifications_read_idx on notifications(read);

-- Insert sample restaurants
insert into restaurants (name, city, address, phone, email, description, price_range, cuisine_type, capacity, rating) values
  ('Gostilna Šestica', 'ljubljana', 'Slovenska cesta 40, Ljubljana', '+386 1 251 36 50', 'sestica@example.com', 'Tradicionalna slovenska kuhinja v središču Ljubljane', '€€', 'Slovenska', 40, 4.5),
  ('Restavracija JB', 'ljubljana', 'Miklošičeva cesta 19, Ljubljana', '+386 1 430 70 70', 'jb@example.com', 'Fine dining z modernistično kuhinjo', '€€€€', 'Moderna', 30, 4.8),
  ('Valvas''or', 'ljubljana', 'Stari trg 7, Ljubljana', '+386 1 425 04 55', 'valvasor@example.com', 'Elegantna restavracija v starem mestnem jedru', '€€€', 'Mednarodno', 50, 4.6),
  ('Monstera Bistro', 'ljubljana', 'Gosposvetska cesta 9, Ljubljana', '+386 40 431 170', 'monstera@example.com', 'Sodobna slovenska kuhinja s sezonskimi sestavinami', '€€€', 'Moderna slovenska', 35, 4.7),
  ('Pri Matiču', 'maribor', 'Ulica heroja Staneta 1, Maribor', '+386 2 234 60 36', 'matic@example.com', 'Tradicionalna gostilna s pestro ponudbo', '€€', 'Slovenska', 60, 4.4),
  ('Restavracija Rošpoh', 'maribor', 'Gosposka ulica 8, Maribor', '+386 2 234 41 41', 'rospoh@example.com', 'Vrhunska kulinarika v historični stavbi', '€€€', 'Mednarodno', 40, 4.6),
  ('Gostilna Lectar', 'bled', 'Linhartov trg 2, Radovljica', '+386 4 537 48 00', 'lectar@example.com', 'Zgodovinska gostilna s tradicijo', '€€', 'Slovenska', 45, 4.5),
  ('Restavracija 1906', 'bled', 'Cesta Svobode 19, Bled', '+386 4 620 36 00', 'info@example.com', 'Elegantna restavracija s pogledom na Blejsko jezero', '€€€€', 'Mednarodno', 50, 4.9),
  ('Gostilna pri Planincu', 'kranj', 'Koroška cesta 17, Kranj', '+386 4 231 60 50', 'planinec@example.com', 'Družinska gostilna s toplo atmosfero', '€€', 'Slovenska', 55, 4.3),
  ('Restavracija Stari Mayr', 'kranj', 'Glavni trg 5, Kranj', '+386 4 202 22 00', 'mayr@example.com', 'Restavracija v historičnem jedru', '€€€', 'Mednarodno', 35, 4.5);

-- Create updated_at trigger function
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- Add updated_at triggers
create trigger update_profiles_updated_at before update on profiles
  for each row execute function update_updated_at_column();

create trigger update_posts_updated_at before update on posts
  for each row execute function update_updated_at_column();
