-- ============================================================================
-- 1. VIDEO KNOWLEDGE BASE (STORES AGENT 1'S DEEP EXTRACTED VIDEO CONTENT)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.video_knowledge_base (
    id BIGSERIAL PRIMARY KEY,
    video_id INTEGER NOT NULL UNIQUE,
    module_id INTEGER,
    program_id INTEGER,
    source_type TEXT NOT NULL DEFAULT 'storage_mp4',   -- 'storage_mp4' | 'youtube' | 'direct_upload'
    source_url TEXT,
    source_engine TEXT NOT NULL DEFAULT 'gemini_video', -- 'gemini_video' | 'groq_whisper' | 'youtube_transcript'
    status TEXT NOT NULL DEFAULT 'ready',               -- 'processing' | 'ready' | 'failed'
    title TEXT,
    summary TEXT,
    teaching_style TEXT,
    transcript_timestamped TEXT,                        -- Full MM:SS teacher speech transcript
    visual_slide_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
    concepts JSONB NOT NULL DEFAULT '[]'::jsonb,        -- Structured concepts, definitions, formulas
    chapters JSONB NOT NULL DEFAULT '[]'::jsonb,        -- MM:SS chapters
    common_misconceptions JSONB NOT NULL DEFAULT '[]'::jsonb,
    assessment_seeds JSONB NOT NULL DEFAULT '[]'::jsonb,-- Easy/Medium/Hard question anchors
    raw_knowledge_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    extracted_by INTEGER,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vkb_module_id ON public.video_knowledge_base(module_id);
CREATE INDEX IF NOT EXISTS idx_vkb_program_id ON public.video_knowledge_base(program_id);

-- ============================================================================
-- 2. OPTIONAL LINK COLUMNS ON PERSONAL VAULT QUIZZES (SAFE IF ALREADY EXISTS)
-- ============================================================================
ALTER TABLE IF EXISTS public.personal_vault_quizzes
    ADD COLUMN IF NOT EXISTS source_video_id INTEGER,
    ADD COLUMN IF NOT EXISTS knowledge_id BIGINT REFERENCES public.video_knowledge_base(id) ON DELETE SET NULL;

