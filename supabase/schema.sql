create extension if not exists pgcrypto;

-- USER PROFILES

create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    full_name text not null,
    email text not null unique,
    matric_number text unique,
    level text check (level in ('100', '200', '300', '400')),
    role text not null default 'student'
        check (role in ('admin', 'lecturer', 'student', 'course_rep')),
    created_at timestamptz default now()
);

-- CREATE A PROFILE AUTOMATICALLY WHEN SOMEONE REGISTERS

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    insert into public.profiles (
        id,
        full_name,
        email,
        matric_number,
        level,
        role
    )
    values (
        new.id,
        coalesce(new.raw_user_meta_data ->> 'full_name', 'New User'),
        new.email,
        nullif(new.raw_user_meta_data ->> 'matric_number', ''),
        new.raw_user_meta_data ->> 'level',
        'student'
    );

    return new;

end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- ROLE CHECKING FUNCTION

create or replace function public.has_role(required_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.profiles
        where id = auth.uid()
        and role = required_role
    );
$$;

create or replace function public.is_assigned_course(
    target_course uuid,
    target_type text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.course_assignments
        where user_id = auth.uid()
        and course_id = target_course
        and assignment_type = target_type
    );
$$;

-- COURSES

create table public.courses (
    id uuid primary key default gen_random_uuid(),
    course_code text not null,
    course_title text not null,
    level text not null check (level in ('100', '200', '300', '400')),
    semester text,
    academic_session text,
    created_at timestamptz default now()
);

-- COURSE ASSIGNMENTS

create table public.course_assignments (
    id uuid primary key default gen_random_uuid(),
    course_id uuid references public.courses(id) on delete cascade,
    user_id uuid references public.profiles(id) on delete cascade,
    assignment_type text not null
        check (assignment_type in ('lecturer', 'course_rep')),
    created_at timestamptz default now(),
    unique(course_id, user_id, assignment_type)
);

-- ANNOUNCEMENTS

create table public.announcements (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    body text not null,
    audience text not null default 'all'
        check (audience in ('all', 'students', 'lecturers')),
    course_id uuid references public.courses(id) on delete set null,
    author_id uuid references public.profiles(id),
    is_published boolean default false,
    created_at timestamptz default now()
);

-- OPPORTUNITIES

create table public.opportunities (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    category text not null,
    description text not null,
    application_url text,
    author_id uuid references public.profiles(id),
    is_published boolean default false,
    created_at timestamptz default now()
);

-- ACADEMIC RESOURCES

create table public.resources (
    id uuid primary key default gen_random_uuid(),
    course_id uuid references public.courses(id) on delete cascade,
    title text not null,
    resource_type text not null,
    file_path text not null,
    uploaded_by uuid references public.profiles(id),
    created_at timestamptz default now()
);

-- ATTENDANCE SESSIONS

create table public.attendance_sessions (
    id uuid primary key default gen_random_uuid(),
    course_id uuid references public.courses(id) on delete cascade,
    session_date date not null,
    starts_at timestamptz not null,
    ends_at timestamptz not null,
    created_by uuid references public.profiles(id),
    is_open boolean default true,
    created_at timestamptz default now(),
    check (ends_at > starts_at)
);

-- ATTENDANCE RECORDS

create table public.attendance_records (
    id uuid primary key default gen_random_uuid(),
    session_id uuid references public.attendance_sessions(id) on delete cascade,
    student_id uuid references public.profiles(id),
    status text not null default 'present'
        check (status in ('present', 'absent', 'late')),
    marked_by uuid references public.profiles(id),
    created_at timestamptz default now(),
    unique(session_id, student_id)
);

-- ENABLE ROW LEVEL SECURITY

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_assignments enable row level security;
alter table public.announcements enable row level security;
alter table public.opportunities enable row level security;
alter table public.resources enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;

-- PROFILE POLICIES

create policy "Users can view their own profile"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.has_role('admin'));

create policy "Admins can manage profiles"
on public.profiles for update
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

create policy "Users can update limited own profile fields"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
);

-- COURSE POLICIES

create policy "Authenticated users can view courses"
on public.courses for select
to authenticated
using (true);

create policy "Admins manage courses"
on public.courses for all
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

-- COURSE ASSIGNMENT POLICIES

create policy "Users can view their assignments"
on public.course_assignments for select
to authenticated
using (user_id = auth.uid() or public.has_role('admin'));

create policy "Admins manage assignments"
on public.course_assignments for all
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

-- ANNOUNCEMENT POLICIES

create policy "Users can view published announcements"
on public.announcements for select
to authenticated
using (
    is_published = true
    and (
        audience = 'all'
        or (audience = 'students' and public.has_role('student'))
        or (audience = 'lecturers' and public.has_role('lecturer'))
        or public.has_role('admin')
        or author_id = auth.uid()
    )
);

create policy "Admins and assigned lecturers can publish"
on public.announcements for insert
to authenticated
with check (
    public.has_role('admin')
    or (
        public.has_role('lecturer')
        and author_id = auth.uid()
        and course_id is not null
        and public.is_assigned_course(course_id, 'lecturer')
    )
);

create policy "Admins and authors can update announcements"
on public.announcements for update
to authenticated
using (
    public.has_role('admin')
    or author_id = auth.uid()
)
with check (
    public.has_role('admin')
    or author_id = auth.uid()
);

create policy "Admins and authors can delete announcements"
on public.announcements for delete
to authenticated
using (
    public.has_role('admin')
    or author_id = auth.uid()
);

-- OPPORTUNITY POLICIES

create policy "Authenticated users view published opportunities"
on public.opportunities for select
to authenticated
using (is_published = true or public.has_role('admin'));

create policy "Admins manage opportunities"
on public.opportunities for all
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

-- RESOURCE POLICIES

create policy "Users can view academic resources"
on public.resources for select
to authenticated
using (
    public.has_role('admin')
    or uploaded_by = auth.uid()
    or public.is_assigned_course(course_id, 'lecturer')
    or exists (
        select 1 from public.courses c
        where c.id = course_id
        and c.level = (
            select p.level from public.profiles p
            where p.id = auth.uid()
        )
    )
);

create policy "Assigned lecturers can upload resources"
on public.resources for insert
to authenticated
with check (
    uploaded_by = auth.uid()
    and public.is_assigned_course(course_id, 'lecturer')
);

create policy "Admins and uploading lecturers can delete resources"
on public.resources for delete
to authenticated
using (
    public.has_role('admin')
    or (
        uploaded_by = auth.uid()
        and public.is_assigned_course(course_id, 'lecturer')
    )
);

-- ATTENDANCE SESSION POLICIES

create policy "Users can view relevant attendance sessions"
on public.attendance_sessions for select
to authenticated
using (
    public.has_role('admin')
    or created_by = auth.uid()
    or public.is_assigned_course(course_id, 'lecturer')
    or public.is_assigned_course(course_id, 'course_rep')
    or exists (
        select 1
        from public.courses c
        join public.profiles p on p.id = auth.uid()
        where c.id = course_id
        and c.level = p.level
    )
);

create policy "Assigned reps can create attendance sessions"
on public.attendance_sessions for insert
to authenticated
with check (
    created_by = auth.uid()
    and public.is_assigned_course(course_id, 'course_rep')
);

create policy "Admins and assigned reps can update sessions"
on public.attendance_sessions for update
to authenticated
using (
    public.has_role('admin')
    or (
        created_by = auth.uid()
        and public.is_assigned_course(course_id, 'course_rep')
    )
)
with check (
    public.has_role('admin')
    or (
        created_by = auth.uid()
        and public.is_assigned_course(course_id, 'course_rep')
    )
);

-- ATTENDANCE RECORD POLICIES

create policy "Students and authorised staff can view attendance"
on public.attendance_records for select
to authenticated
using (
    student_id = auth.uid()
    or public.has_role('admin')
    or exists (
        select 1
        from public.attendance_sessions s
        where s.id = session_id
        and (
            s.created_by = auth.uid()
            or public.is_assigned_course(s.course_id, 'course_rep')
            or public.is_assigned_course(s.course_id, 'lecturer')
        )
    )
);

create policy "Assigned reps can record attendance"
on public.attendance_records for insert
to authenticated
with check (
    marked_by = auth.uid()
    and exists (
        select 1
        from public.attendance_sessions s
        where s.id = session_id
        and s.is_open = true
        and (
            public.has_role('admin')
            or public.is_assigned_course(s.course_id, 'course_rep')
        )
    )
);

create policy "Admins and assigned reps can update attendance"
on public.attendance_records for update
to authenticated
using (
    public.has_role('admin')
    or exists (
        select 1
        from public.attendance_sessions s
        where s.id = session_id
        and public.is_assigned_course(s.course_id, 'course_rep')
    )
)
with check (
    public.has_role('admin')
    or exists (
        select 1
        from public.attendance_sessions s
        where s.id = session_id
        and public.is_assigned_course(s.course_id, 'course_rep')
    )
);

-- STORAGE BUCKET

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'academic-resources',
    'academic-resources',
    false,
    15728640,
    array[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ]
)
on conflict (id) do nothing;

-- STORAGE POLICIES

create policy "Assigned lecturers upload academic files"
on storage.objects for insert
to authenticated
with check (
    bucket_id = 'academic-resources'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.has_role('lecturer')
);

create policy "Authorised users read academic files"
on storage.objects for select
to authenticated
using (
    bucket_id = 'academic-resources'
    and (
        public.has_role('admin')
        or (storage.foldername(name))[1] = auth.uid()::text
        or exists (
            select 1
            from public.resources r
            join public.courses c on c.id = r.course_id
            join public.profiles p on p.id = auth.uid()
            where r.file_path = name
            and c.level = p.level
        )
    )
);

create policy "File owners and admins delete academic files"
on storage.objects for delete
to authenticated
using (
    bucket_id = 'academic-resources'
    and (
        public.has_role('admin')
        or (storage.foldername(name))[1] = auth.uid()::text
    )
);