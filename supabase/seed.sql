-- ==============================================================================
-- INITIAL DATA MIGRATION (MATCHES LIVE VERIFIED RECORDS IN ovbltlsopylslenvxrhp)
-- Run ONCE after supabase/schema.sql in your dedicated "rudra-portfolio" project.
-- ==============================================================================

-- 1. Technology Categories (5 preserved categories)
INSERT INTO public.technology_categories (slug, name, description, icon, accent, display_order)
VALUES
  ('programming', 'Programming', 'Core languages for algorithmic problem solving and software foundations.', 'Terminal', 'lime', 0),
  ('web-development', 'Web Development', 'Building responsive, accessible interfaces and interactive client-side apps.', 'Globe', 'teal', 1),
  ('ai-ml', 'AI & Machine Learning', 'Foundational data processing and machine learning exploration.', 'BrainCircuit', 'teal', 2),
  ('database', 'Database', 'Structured data modeling, relational querying, and core database concepts.', 'Database', 'lime', 3),
  ('tools', 'Tools', 'Daily developer environment for version control and clean workflows.', 'Wrench', 'chrome', 4)
ON CONFLICT (slug) DO NOTHING;

-- 2. Technologies (15 preserved items mapped cleanly to categories)
WITH cats AS (SELECT id, slug FROM public.technology_categories)
INSERT INTO public.technologies (category_id, name, icon, description, display_order)
SELECT c.id, v.name, '', '', v.ord
FROM (VALUES
  ('programming', 'C', 0),
  ('programming', 'C++', 1),
  ('programming', 'Python', 2),
  ('web-development', 'HTML', 0),
  ('web-development', 'CSS', 1),
  ('web-development', 'JavaScript', 2),
  ('web-development', 'React.js', 3),
  ('ai-ml', 'Machine Learning Fundamentals', 0),
  ('ai-ml', 'NumPy', 1),
  ('ai-ml', 'Pandas', 2),
  ('database', 'MySQL', 0),
  ('database', 'DBMS Fundamentals', 1),
  ('tools', 'Git', 0),
  ('tools', 'GitHub', 1),
  ('tools', 'VS Code', 2)
) AS v(slug, name, ord)
JOIN cats c ON c.slug = v.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.technologies t WHERE t.category_id = c.id AND t.name = v.name
);

-- 3. Current Learning Goals (4 preserved goals)
INSERT INTO public.learning_goals (title, description, category, display_order)
SELECT v.title, '', v.cat, v.ord
FROM (VALUES
  ('React.js', 'Frontend Architecture', 0),
  ('Backend Development', 'Server & APIs', 1),
  ('Database Management Systems', 'Data Modeling', 2),
  ('Data Structures & Algorithms', 'Problem Solving', 3)
) AS v(title, cat, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.learning_goals g WHERE g.title = v.title
);

-- 4. Featured Projects (3 preserved records synced with live verified EV3 specs)
INSERT INTO public.projects (
  slug, title, short_description, detailed_description, category,
  thumbnail_path, gallery_paths, technology_stack, tools_used, features, role,
  highlights, hardware_specs, software_specs, challenges,
  github_url, source_code_url, live_demo_url, documentation_url, video_url,
  external_references, status, is_placeholder_entry, display_order
)
VALUES
  (
    'ai-code-review',
    'AI-Based Code Review & Debugging Platform',
    'An AI-powered platform concept designed to analyze code, identify errors, explain problems, and suggest optimizations.',
    'An AI-powered platform concept designed to analyze code, identify errors, explain problems, and suggest optimizations.',
    'AI & Software Engineering Concept',
    './images/project-ai-code-review.svg',
    ARRAY[]::TEXT[],
    ARRAY['Python', 'AI / ML Concepts', 'JavaScript', 'React.js'],
    ARRAY['React.js', 'Python'],
    ARRAY['Automated error pattern analysis', 'Actionable optimization suggestions'],
    '',
    ARRAY[
      'Designed around clear error explanation and actionable code optimization feedback',
      'Focused on helping developers spot bugs faster and learn cleaner patterns'
    ],
    ARRAY[]::TEXT[],
    ARRAY[]::TEXT[],
    ARRAY[]::TEXT[],
    '', '', '', '', '',
    '[]'::jsonb,
    'ongoing',
    FALSE,
    0
  ),
  (
    'lego-ev3-robot',
    'LEGO Mindstorms EV3 Racing Robot',
    'A collaborative four-member robotics project built for the Techyon college event, programming a LEGO Mindstorms EV3 racing robot in Python with Pybricks for differential drive motor control, Port S2 colour detection, and mobile operation via the Commander App.',
    'A collaborative four-member robotics project built for the Techyon college event, programming a LEGO Mindstorms EV3 racing robot in Python with Pybricks for differential drive motor control, Port S2 colour detection, and mobile operation via the Commander App.',
    'Robotics & Embedded Programming',
    './images/project-ev3-robot.svg',
    ARRAY[]::TEXT[],
    ARRAY['Python', 'Pybricks', 'LEGO Mindstorms EV3', 'Commander App'],
    ARRAY['Python', 'Pybricks', 'Commander App'],
    ARRAY[
      'Robot racing with differential drive control through Motors B and C',
      'Colour detection using the Port S2 Colour Sensor for track response',
      'Mobile-based movement control integrated via the Commander App'
    ],
    'Techyon College Event • 4-Member Team Build',
    ARRAY[
      'Robot racing with differential drive control through Motors B and C',
      'Colour detection using the Port S2 Colour Sensor for track response',
      'Mobile-based movement control integrated via the Commander App',
      'Four-member team contributions across assembly, Python Pybricks programming, testing, and debugging'
    ],
    ARRAY[
      'LEGO Mindstorms EV3 Intelligent Brick',
      'Two drive motors (Ports B and C)',
      'Colour Sensor connected to Port S2',
      'Wheel Diameter: 56 mm',
      'Axle Track: 114 mm'
    ],
    ARRAY[
      'Python',
      'Pybricks',
      'Commander App (Mobile Control)'
    ],
    ARRAY[
      'Tuning drive speed and turn rates around the 56 mm wheel diameter and 114 mm axle track geometry',
      'Calibrating Port S2 Colour Sensor readings across real floor and track lighting during Techyon testing',
      'Coordinating iterative mechanical assembly checks with Python debugging across a four-member team'
    ],
    'https://github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics',
    'https://github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics/tree/main/programs',
    '',
    'https://github.com/Rudra-pratap-shrivastava/-LEGO-EV3-Robotics/blob/main/documentation/hardware.md',
    './videos/lego-ev3-robot.mp4',
    '[
      {"label":"Pybricks BLE","url":"https://github.com/czuryk/Lego/tree/main/PyBricks/BLE"},
      {"label":"Pybricks Technical Information","url":"https://github.com/pybricks/technical-info"},
      {"label":"Awesome LEGO Mindstorms","url":"https://github.com/Naramsim/awesome-lego-mindstorms"}
    ]'::jsonb,
    'ongoing',
    FALSE,
    1
  ),
  (
    'future-project-slot',
    'Upcoming Project Slot (Easy to Add)',
    'This structured placeholder is ready for my upcoming full-stack web, DBMS, or AI/ML projects as I continue building and shipping new work.',
    'This structured placeholder is ready for my upcoming full-stack web, DBMS, or AI/ML projects as I continue building and shipping new work.',
    'Editable Project Template',
    './images/project-placeholder.svg',
    ARRAY[]::TEXT[],
    ARRAY['React.js', 'Backend Development', 'MySQL / DBMS', 'Python'],
    ARRAY[]::TEXT[],
    ARRAY[]::TEXT[],
    '',
    ARRAY[
      'Add a new entry in src/data/portfolioData.js with title, image, stack, and links',
      'Automatically integrates into both desktop pinned showcase and mobile view'
    ],
    ARRAY[]::TEXT[],
    ARRAY[]::TEXT[],
    ARRAY[]::TEXT[],
    '', '', '', '', '',
    '[]'::jsonb,
    'upcoming',
    TRUE,
    2
  )
ON CONFLICT (slug) DO NOTHING;

-- 5. Designate your Single Admin User:
-- After creating your single admin user in Supabase Authentication -> Users,
-- copy that user's UUID and execute ONLY the following statement once:
--
-- INSERT INTO public.portfolio_admins (user_id)
-- VALUES ('YOUR-ADMIN-USER-UUID-HERE')
-- ON CONFLICT (singleton_key) DO UPDATE SET user_id = EXCLUDED.user_id;
