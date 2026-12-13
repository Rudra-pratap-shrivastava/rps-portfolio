import {
  ABOUT_CONTENT,
  PERSONAL_INFO,
  PROJECTS_DATA,
  SKILL_CATEGORIES,
} from '../data/portfolioData';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);

// Static baseline placeholder entry cloned read-only from baseline PROJECTS_DATA
const PLACEHOLDER_PROJECT_TEMPLATE = PROJECTS_DATA.find((p) => p.isPlaceholderEntry) || {
  id: 'future-project-slot',
  slug: 'future-project-slot',
  indexLabel: '03',
  category: 'Editable Project Template',
  title: 'Upcoming Project Slot (Easy to Add)',
  description:
    'This structured placeholder is ready for my upcoming full-stack web, DBMS, or AI/ML projects as I continue building and shipping new work.',
  image: './images/project-placeholder.svg',
  imageAlt: 'Template illustration for upcoming portfolio project',
  technologies: ['React.js', 'Backend Development', 'MySQL / DBMS', 'Python'],
  highlights: [
    'Add new projects dynamically through the Admin Dashboard',
    'Automatically integrates into both desktop showcase and mobile view',
  ],
  githubUrl: '',
  liveUrl: '',
  status: 'upcoming',
  isPlaceholderEntry: true,
};

export function sanitizeSlug(text) {
  return (
    String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

export function isValidSafeUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return true; // optional links may be empty
  if (trimmed.startsWith('./') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resolveStoragePublicUrl(bucket, rawPath) {
  const val = String(rawPath || '').trim();
  if (!val) return '';
  if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('./') || val.startsWith('/')) {
    return val;
  }
  if (!supabase) return val;
  const { data } = supabase.storage.from(bucket).getPublicUrl(val);
  return data?.publicUrl || val;
}

function mapDbProjectRow(row, index) {
  const status = ['upcoming', 'ongoing', 'completed'].includes(row.status) ? row.status : 'ongoing';
  const rawThumb = row.thumbnail_path || './images/project-placeholder.svg';
  const resolvedThumb = resolveStoragePublicUrl('portfolio-media', rawThumb);
  const resolvedVideo = resolveStoragePublicUrl('portfolio-media', row.video_url || '');

  // Never display fake links for upcoming planned projects
  const allowPublicLinks = status !== 'upcoming';

  return {
    id: row.slug || row.id,
    dbId: row.id,
    slug: row.slug,
    indexLabel: String(index + 1).padStart(2, '0'),
    category: row.category || 'Software Engineering',
    title: row.title,
    description: row.short_description,
    detailedDescription: row.detailed_description || row.short_description,
    image: resolvedThumb,
    thumbnailPath: row.thumbnail_path || '',
    imageAlt: `Visual preview of ${row.title}`,
    galleryPaths: Array.isArray(row.gallery_paths)
      ? row.gallery_paths.map((g) => resolveStoragePublicUrl('portfolio-media', g))
      : [],
    rawGalleryPaths: Array.isArray(row.gallery_paths) ? row.gallery_paths : [],
    technologies: Array.isArray(row.technology_stack) ? row.technology_stack : [],
    toolsUsed: Array.isArray(row.tools_used) ? row.tools_used : [],
    features: Array.isArray(row.features) ? row.features : [],
    role: row.role || '',
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    hardwareSpecs: Array.isArray(row.hardware_specs) ? row.hardware_specs : [],
    softwareSpecs: Array.isArray(row.software_specs) ? row.software_specs : [],
    challenges: Array.isArray(row.challenges) ? row.challenges : [],
    externalReferences: Array.isArray(row.external_references) ? row.external_references : [],
    githubUrl: allowPublicLinks ? row.github_url || '' : '',
    sourceCodeUrl: allowPublicLinks ? row.source_code_url || '' : '',
    liveUrl: allowPublicLinks ? row.live_demo_url || '' : '',
    documentationUrl: allowPublicLinks ? row.documentation_url || '' : '',
    rawGithubUrl: row.github_url || '',
    rawSourceCodeUrl: row.source_code_url || '',
    rawLiveUrl: row.live_demo_url || '',
    rawDocumentationUrl: row.documentation_url || '',
    video: resolvedVideo || '',
    videoPoster: resolvedThumb,
    hudTelemetry:
      row.slug === 'lego-ev3-robot'
        ? {
            unitId: 'EV3-UNIT-02',
            system: 'MOTORS B/C + COLOR S2',
            runtime: 'PYTHON / PYBRICKS',
          }
        : undefined,
    status,
    isPlaceholderEntry: Boolean(row.is_placeholder_entry),
    displayOrder: typeof row.display_order === 'number' ? row.display_order : index,
  };
}

/**
 * Dynamic Upcoming Project Slot rule (Part 5.4):
 * - When a real upcoming project exists, render the real projects dynamically without template duplication.
 * - When zero upcoming projects exist, append the structured Upcoming Project Slot placeholder.
 */
export function resolveDisplayProjects(rawRows, { includePlaceholderIfNoUpcoming = true } = {}) {
  const mapped = rawRows.map((r, i) => (r.dbId ? r : mapDbProjectRow(r, i)));
  const realEntries = mapped.filter((p) => !p.isPlaceholderEntry);
  const storedPlaceholder = mapped.find((p) => p.isPlaceholderEntry);
  const hasRealUpcoming = realEntries.some((p) => p.status === 'upcoming');

  let combined = realEntries;
  if (!hasRealUpcoming && includePlaceholderIfNoUpcoming) {
    combined = [...realEntries, storedPlaceholder || PLACEHOLDER_PROJECT_TEMPLATE];
  } else if (storedPlaceholder && realEntries.length === 0) {
    combined = [storedPlaceholder];
  }

  return combined.map((proj, idx) => ({
    ...proj,
    indexLabel: String(idx + 1).padStart(2, '0'),
  }));
}

export function getBaselinePortfolioState() {
  return {
    projects: PROJECTS_DATA.map((p, idx) => ({
      ...p,
      detailedDescription: p.description,
      toolsUsed: p.toolsUsed || [],
      features: p.features || [],
      role: p.role || '',
      documentationUrl: p.documentationUrl || '',
      galleryPaths: [],
      rawGalleryPaths: [],
      status: p.isPlaceholderEntry ? 'upcoming' : 'ongoing',
      displayOrder: idx,
    })),
    skillCategories: SKILL_CATEGORIES.map((c, idx) => ({
      ...c,
      dbId: null,
      displayOrder: idx,
      skillItems: c.skills.map((name, sIdx) => ({
        id: `${c.id}-${sIdx}`,
        dbId: null,
        name,
        icon: '',
        description: '',
        categoryId: c.id,
        displayOrder: sIdx,
      })),
    })),
    learningGoals: ABOUT_CONTENT.currentGoals.map((title, idx) => ({
      id: `goal-${idx}`,
      dbId: null,
      title,
      description: '',
      category: '',
      displayOrder: idx,
    })),
    resume: {
      id: 'local-default',
      originalFilename: PERSONAL_INFO.resumeFileName,
      url: PERSONAL_INFO.resumePath,
      storagePath: PERSONAL_INFO.resumePath,
      isPlaceholder: PERSONAL_INFO.isResumePlaceholder,
      isAvailable: true,
      uploadedAt: null,
    },
  };
}

// ------------------------------------------------------------------------------
// PUBLIC READS (Anon / Public Visitor Safe)
// ------------------------------------------------------------------------------
export async function fetchPublicPortfolioData() {
  const baseline = getBaselinePortfolioState();
  if (!isSupabaseConfigured || !supabase) {
    return { ...baseline, source: 'local-baseline' };
  }

  try {
    const [projRes, catRes, techRes, goalsRes, resumeRes] = await Promise.all([
      supabase.from('projects').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: true }),
      supabase.from('technology_categories').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: true }),
      supabase.from('technologies').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: true }),
      supabase.from('learning_goals').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: true }),
      supabase.from('resume_metadata').select('*').order('uploaded_at', { ascending: false }),
    ]);

    const anyError = projRes.error || catRes.error || techRes.error || goalsRes.error || resumeRes.error;
    if (anyError) {
      return { ...baseline, source: 'local-baseline', dbError: anyError.message };
    }

    const dbProjects = Array.isArray(projRes.data) && projRes.data.length > 0
      ? resolveDisplayProjects(projRes.data)
      : baseline.projects;

    const dbCategories =
      Array.isArray(catRes.data) && catRes.data.length > 0
        ? catRes.data.map((cat) => {
            const catTechs = (techRes.data || [])
              .filter((t) => t.category_id === cat.id)
              .map((t) => ({
                id: t.id,
                dbId: t.id,
                name: t.name,
                icon: t.icon || '',
                description: t.description || '',
                categoryId: t.category_id,
                displayOrder: t.display_order,
              }));
            return {
              id: cat.id,
              dbId: cat.id,
              slug: cat.slug,
              title: cat.name,
              iconName: cat.icon || 'Terminal',
              accent: cat.accent || 'lime',
              description: cat.description || '',
              displayOrder: cat.display_order,
              skills: catTechs.map((t) => t.name),
              skillItems: catTechs,
            };
          })
        : baseline.skillCategories;

    const dbGoals =
      Array.isArray(goalsRes.data) && goalsRes.data.length > 0
        ? goalsRes.data.map((g) => ({
            id: g.id,
            dbId: g.id,
            title: g.title,
            description: g.description || '',
            category: g.category || '',
            displayOrder: g.display_order,
          }))
        : baseline.learningGoals;

    const resumeRows = Array.isArray(resumeRes.data) ? resumeRes.data : [];
    const activeResumeRow = resumeRows.find((r) => r.is_active);
    let resolvedResume = baseline.resume;
    if (activeResumeRow) {
      resolvedResume = {
        id: activeResumeRow.id,
        originalFilename: activeResumeRow.original_filename,
        url: resolveStoragePublicUrl('portfolio-resume', activeResumeRow.storage_path),
        storagePath: activeResumeRow.storage_path,
        isPlaceholder: false,
        isAvailable: true,
        uploadedAt: activeResumeRow.uploaded_at,
        fileSizeBytes: activeResumeRow.file_size_bytes,
      };
    } else if (resumeRows.length > 0) {
      // Admin uploaded & later explicitly deleted all resumes -> Unavailable state
      resolvedResume = {
        id: null,
        originalFilename: '',
        url: '',
        storagePath: '',
        isPlaceholder: false,
        isAvailable: false,
        uploadedAt: null,
      };
    }

    return {
      projects: dbProjects,
      skillCategories: dbCategories,
      learningGoals: dbGoals,
      resume: resolvedResume,
      source: 'supabase',
    };
  } catch (err) {
    return { ...baseline, source: 'local-baseline', dbError: err.message };
  }
}

// ------------------------------------------------------------------------------
// SINGLE-ADMIN AUTHENTICATION & AUTHORIZATION
// ------------------------------------------------------------------------------
export async function checkServerAdminAuth() {
  if (!isSupabaseConfigured || !supabase) {
    return { isAuthenticated: false, isAdmin: false, user: null };
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user || null;
  if (!user) return { isAuthenticated: false, isAdmin: false, user: null };

  const { data: isAdmin, error } = await supabase.rpc('check_is_admin');
  if (error || !isAdmin) {
    return { isAuthenticated: true, isAdmin: false, user };
  }
  return { isAuthenticated: true, isAdmin: true, user };
}

export async function signInPortfolioAdmin(email, password) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to activate admin features.');
  }
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail || !password) {
    throw new Error('Please enter both your admin email and password.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data?.user) {
    throw new Error(error?.message || 'Authentication failed. Check your email and password.');
  }

  const { data: isAdmin, error: rpcErr } = await supabase.rpc('check_is_admin');
  if (rpcErr || !isAdmin) {
    await supabase.auth.signOut();
    throw new Error('Access denied: This account is not registered as the portfolio administrator.');
  }

  return data.user;
}

export async function reverifyAdminPassword(password) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const email = sessionData?.session?.user?.email;
  if (!email) {
    throw new Error('Admin session expired. Please sign in again.');
  }
  return signInPortfolioAdmin(email, password);
}

export async function signOutPortfolioAdmin() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

async function assertVerifiedAdmin() {
  const { isAdmin } = await checkServerAdminAuth();
  if (!isAdmin) {
    throw new Error('Unauthorized: Admin authentication required.');
  }
}

// ------------------------------------------------------------------------------
// RESUME CRUD (Safe Upload Replacement + Explicit Delete)
// ------------------------------------------------------------------------------
export async function validatePdfFile(file) {
  if (!file) throw new Error('Please choose a PDF file.');
  if (file.size <= 0) throw new Error('Selected file is empty.');
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('Resume PDF exceeds the 10 MB maximum file size limit.');
  }
  const lower = file.name.toLowerCase();
  if (file.type !== 'application/pdf' && !lower.endsWith('.pdf')) {
    throw new Error('Only PDF files (.pdf) are permitted for resume uploads.');
  }
  // Inspect magic bytes %PDF- to block disguised file types
  const headerSlice = await file.slice(0, 5).text();
  if (headerSlice !== '%PDF-') {
    throw new Error('Invalid PDF signature: file does not appear to be a real PDF document.');
  }
}

export async function uploadAndActivateResume(file, onProgress) {
  await assertVerifiedAdmin();
  await validatePdfFile(file);

  onProgress?.(15);
  const safeBase = sanitizeSlug(file.name.replace(/\.pdf$/i, ''));
  const storagePath = `resumes/${Date.now()}-${safeBase}.pdf`;

  const { error: uploadErr } = await supabase.storage
    .from('portfolio-resume')
    .upload(storagePath, file, {
      contentType: 'application/pdf',
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadErr) {
    throw new Error(`Upload failed: ${uploadErr.message}`);
  }
  onProgress?.(65);

  const { data: prevActive, error: prevErr } = await supabase
    .from('resume_metadata')
    .select('id, storage_path')
    .eq('is_active', true);

  if (prevErr) {
    await supabase.storage.from('portfolio-resume').remove([storagePath]);
    throw new Error(`Metadata save failed: ${prevErr.message}`);
  }

  // Insert inactive metadata first so the previous active resume stays live until swap succeeds
  const { data: insertedRow, error: metaErr } = await supabase
    .from('resume_metadata')
    .insert({
      original_filename: file.name,
      storage_path: storagePath,
      file_size_bytes: file.size,
      mime_type: 'application/pdf',
      is_active: false,
    })
    .select('id')
    .single();

  if (metaErr || !insertedRow?.id) {
    await supabase.storage.from('portfolio-resume').remove([storagePath]);
    throw new Error(`Metadata save failed: ${metaErr?.message || 'Unable to store resume metadata row.'}`);
  }
  onProgress?.(80);

  const prevIds = Array.isArray(prevActive) ? prevActive.map((r) => r.id) : [];
  if (prevIds.length > 0) {
    const { error: deactErr } = await supabase
      .from('resume_metadata')
      .update({ is_active: false })
      .in('id', prevIds);

    if (deactErr) {
      await supabase.from('resume_metadata').delete().eq('id', insertedRow.id);
      await supabase.storage.from('portfolio-resume').remove([storagePath]);
      throw new Error(`Metadata replacement failed: ${deactErr.message}`);
    }
  }

  const { error: activateErr } = await supabase
    .from('resume_metadata')
    .update({ is_active: true })
    .eq('id', insertedRow.id);

  if (activateErr) {
    if (prevIds.length > 0) {
      await supabase.from('resume_metadata').update({ is_active: true }).in('id', prevIds);
    }
    await supabase.from('resume_metadata').delete().eq('id', insertedRow.id);
    await supabase.storage.from('portfolio-resume').remove([storagePath]);
    throw new Error(`Metadata activation failed: ${activateErr.message}`);
  }
  onProgress?.(92);

  // Clean up previous Storage objects only AFTER replacement is committed and active
  if (Array.isArray(prevActive) && prevActive.length > 0) {
    const prevPaths = prevActive
      .map((r) => r.storage_path)
      .filter((p) => p && !p.startsWith('./') && !p.startsWith('/'));
    if (prevPaths.length > 0) {
      await supabase.storage.from('portfolio-resume').remove(prevPaths);
    }
  }

  onProgress?.(100);
}

export async function deleteActiveResume(activeResume) {
  await assertVerifiedAdmin();
  if (!activeResume?.id || activeResume.id === 'local-default') {
    throw new Error('No Supabase resume upload is currently active to delete.');
  }

  // Insert or mark inactive cleanly (keep metadata history inactive so loader shows Unavailable)
  const { error: updErr } = await supabase
    .from('resume_metadata')
    .update({ is_active: false })
    .eq('id', activeResume.id);

  if (updErr) {
    throw new Error(`Failed to deactivate resume metadata: ${updErr.message}`);
  }

  if (activeResume.storagePath && !activeResume.storagePath.startsWith('./')) {
    await supabase.storage.from('portfolio-resume').remove([activeResume.storagePath]);
  }
}

// ------------------------------------------------------------------------------
// STORAGE MEDIA HELPER (Project Thumbnail & Gallery Uploads)
// ------------------------------------------------------------------------------
export async function uploadProjectMediaImage(file) {
  await assertVerifiedAdmin();
  if (!file) throw new Error('No image selected.');
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported image format. Please use PNG, JPG, WebP, or SVG.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image exceeds the 5 MB limit.');
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const filePath = `projects/${Date.now()}-${sanitizeSlug(file.name.replace(/\.[^.]+$/, ''))}.${ext}`;
  const { error } = await supabase.storage.from('portfolio-media').upload(filePath, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(`Image upload failed: ${error.message}`);
  return filePath;
}

// ------------------------------------------------------------------------------
// PROJECTS CRUD
// ------------------------------------------------------------------------------
export async function saveProjectRecord(payload, editingDbId = null) {
  await assertVerifiedAdmin();

  const title = String(payload.title || '').trim();
  const shortDesc = String(payload.shortDescription || '').trim();
  if (title.length < 2) throw new Error('Project title must be at least 2 characters.');
  if (shortDesc.length < 8) throw new Error('Short description must be at least 8 characters.');

  for (const [label, url] of [
    ['GitHub URL', payload.githubUrl],
    ['Source Code URL', payload.sourceCodeUrl],
    ['Live Demo URL', payload.liveUrl],
    ['Documentation URL', payload.documentationUrl],
    ['Video URL', payload.videoUrl],
  ]) {
    if (!isValidSafeUrl(url)) {
      throw new Error(`${label} must start with https://, http://, or a valid asset path.`);
    }
  }

  const row = {
    slug: editingDbId ? undefined : `${sanitizeSlug(title)}-${Date.now().toString(36).slice(-4)}`,
    title,
    short_description: shortDesc,
    detailed_description: String(payload.detailedDescription || shortDesc).trim(),
    category: String(payload.category || 'Software Engineering').trim(),
    thumbnail_path: String(payload.thumbnailPath || './images/project-placeholder.svg').trim(),
    gallery_paths: Array.isArray(payload.galleryPaths) ? payload.galleryPaths.filter(Boolean) : [],
    technology_stack: Array.isArray(payload.technologies) ? payload.technologies.filter(Boolean) : [],
    tools_used: Array.isArray(payload.toolsUsed) ? payload.toolsUsed.filter(Boolean) : [],
    features: Array.isArray(payload.features) ? payload.features.filter(Boolean) : [],
    role: String(payload.role || '').trim(),
    highlights: Array.isArray(payload.highlights) ? payload.highlights.filter(Boolean) : [],
    hardware_specs: Array.isArray(payload.hardwareSpecs) ? payload.hardwareSpecs.filter(Boolean) : [],
    software_specs: Array.isArray(payload.softwareSpecs) ? payload.softwareSpecs.filter(Boolean) : [],
    challenges: Array.isArray(payload.challenges) ? payload.challenges.filter(Boolean) : [],
    github_url: String(payload.githubUrl || '').trim(),
    source_code_url: String(payload.sourceCodeUrl || '').trim(),
    live_demo_url: String(payload.liveUrl || '').trim(),
    documentation_url: String(payload.documentationUrl || '').trim(),
    video_url: String(payload.videoUrl || '').trim(),
    external_references: Array.isArray(payload.externalReferences)
      ? payload.externalReferences.filter((r) => r?.label && isValidSafeUrl(r?.url))
      : [],
    status: ['upcoming', 'ongoing', 'completed'].includes(payload.status) ? payload.status : 'upcoming',
    is_placeholder_entry: Boolean(payload.isPlaceholderEntry),
    display_order: Number.isFinite(payload.displayOrder) ? payload.displayOrder : 0,
  };

  if (editingDbId) {
    delete row.slug;
    const { error } = await supabase.from('projects').update(row).eq('id', editingDbId);
    if (error) throw new Error(`Failed to update project: ${error.message}`);
  } else {
    const { error } = await supabase.from('projects').insert(row);
    if (error) throw new Error(`Failed to create project: ${error.message}`);
  }
}

export async function deleteProjectRecord(project) {
  await assertVerifiedAdmin();
  if (!project?.dbId) throw new Error('Cannot delete unsaved fallback project.');

  const { error } = await supabase.from('projects').delete().eq('id', project.dbId);
  if (error) throw new Error(`Failed to delete project: ${error.message}`);

  const pathsToRemove = [
    project.thumbnailPath,
    ...(Array.isArray(project.rawGalleryPaths) ? project.rawGalleryPaths : []),
  ].filter((p) => p && !p.startsWith('./') && !p.startsWith('/') && !p.startsWith('http'));

  if (pathsToRemove.length > 0) {
    await supabase.storage.from('portfolio-media').remove(pathsToRemove);
  }
}

export async function swapProjectOrder(list, idxA, idxB) {
  await assertVerifiedAdmin();
  const a = list[idxA];
  const b = list[idxB];
  if (!a?.dbId || !b?.dbId) return;
  const [resA, resB] = await Promise.all([
    supabase.from('projects').update({ display_order: idxB }).eq('id', a.dbId),
    supabase.from('projects').update({ display_order: idxA }).eq('id', b.dbId),
  ]);
  const err = resA.error || resB.error;
  if (err) throw new Error(`Failed to reorder projects: ${err.message}`);
}

// ------------------------------------------------------------------------------
// TECHNOLOGY CATEGORIES & TECHNOLOGIES CRUD
// ------------------------------------------------------------------------------
export async function saveCategoryRecord(payload, editingId = null) {
  await assertVerifiedAdmin();
  const name = String(payload.name || '').trim();
  if (name.length < 2) throw new Error('Category name must be at least 2 characters.');

  const row = {
    name,
    description: String(payload.description || '').trim(),
    icon: String(payload.icon || 'Terminal').trim(),
    accent: ['lime', 'teal', 'chrome', 'purple', 'blue', 'cyan'].includes(payload.accent)
      ? payload.accent
      : 'lime',
    display_order: Number.isFinite(payload.displayOrder) ? payload.displayOrder : 0,
  };

  if (editingId) {
    const { error } = await supabase.from('technology_categories').update(row).eq('id', editingId);
    if (error) throw new Error(`Failed to update category: ${error.message}`);
  } else {
    row.slug = `${sanitizeSlug(name)}-${Date.now().toString(36).slice(-4)}`;
    const { error } = await supabase.from('technology_categories').insert(row);
    if (error) throw new Error(`Failed to add category: ${error.message}`);
  }
}

export async function deleteCategoryRecord(categoryId) {
  await assertVerifiedAdmin();
  const { error } = await supabase.from('technology_categories').delete().eq('id', categoryId);
  if (error) throw new Error(`Failed to delete category: ${error.message}`);
}

export async function swapCategoryOrder(categories, idxA, idxB) {
  await assertVerifiedAdmin();
  const a = categories[idxA];
  const b = categories[idxB];
  if (!a?.id || !b?.id) return;
  const [resA, resB] = await Promise.all([
    supabase.from('technology_categories').update({ display_order: idxB }).eq('id', a.id),
    supabase.from('technology_categories').update({ display_order: idxA }).eq('id', b.id),
  ]);
  const err = resA.error || resB.error;
  if (err) throw new Error(`Failed to reorder categories: ${err.message}`);
}

export async function saveTechnologyRecord(payload, editingId = null) {
  await assertVerifiedAdmin();
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('Technology name is required.');
  if (!payload.categoryId) throw new Error('Please choose a category.');

  const row = {
    name,
    category_id: payload.categoryId,
    icon: String(payload.icon || '').trim(),
    description: String(payload.description || '').trim(),
    display_order: Number.isFinite(payload.displayOrder) ? payload.displayOrder : 0,
  };

  if (editingId) {
    const { error } = await supabase.from('technologies').update(row).eq('id', editingId);
    if (error) throw new Error(`Failed to update technology: ${error.message}`);
  } else {
    const { error } = await supabase.from('technologies').insert(row);
    if (error) throw new Error(`Failed to add technology: ${error.message}`);
  }
}

export async function deleteTechnologyRecord(techId) {
  await assertVerifiedAdmin();
  const { error } = await supabase.from('technologies').delete().eq('id', techId);
  if (error) throw new Error(`Failed to delete technology: ${error.message}`);
}

export async function swapTechnologyOrder(techs, idxA, idxB) {
  await assertVerifiedAdmin();
  const a = techs[idxA];
  const b = techs[idxB];
  if (!a?.id || !b?.id) return;
  const [resA, resB] = await Promise.all([
    supabase.from('technologies').update({ display_order: idxB }).eq('id', a.id),
    supabase.from('technologies').update({ display_order: idxA }).eq('id', b.id),
  ]);
  const err = resA.error || resB.error;
  if (err) throw new Error(`Failed to reorder technologies: ${err.message}`);
}

// ------------------------------------------------------------------------------
// LEARNING GOALS CRUD
// ------------------------------------------------------------------------------
export async function saveLearningGoalRecord(payload, editingId = null) {
  await assertVerifiedAdmin();
  const title = String(payload.title || '').trim();
  if (title.length < 2) throw new Error('Goal title must be at least 2 characters.');

  const row = {
    title,
    description: String(payload.description || '').trim(),
    category: String(payload.category || '').trim(),
    display_order: Number.isFinite(payload.displayOrder) ? payload.displayOrder : 0,
  };

  if (editingId) {
    const { error } = await supabase.from('learning_goals').update(row).eq('id', editingId);
    if (error) throw new Error(`Failed to update learning goal: ${error.message}`);
  } else {
    const { error } = await supabase.from('learning_goals').insert(row);
    if (error) throw new Error(`Failed to add learning goal: ${error.message}`);
  }
}

export async function deleteLearningGoalRecord(goalId) {
  await assertVerifiedAdmin();
  const { error } = await supabase.from('learning_goals').delete().eq('id', goalId);
  if (error) throw new Error(`Failed to delete learning goal: ${error.message}`);
}

export async function swapLearningGoalOrder(goals, idxA, idxB) {
  await assertVerifiedAdmin();
  const a = goals[idxA];
  const b = goals[idxB];
  if (!a?.id || !b?.id) return;
  const [resA, resB] = await Promise.all([
    supabase.from('learning_goals').update({ display_order: idxB }).eq('id', a.id),
    supabase.from('learning_goals').update({ display_order: idxA }).eq('id', b.id),
  ]);
  const err = resA.error || resB.error;
  if (err) throw new Error(`Failed to reorder learning goals: ${err.message}`);
}
