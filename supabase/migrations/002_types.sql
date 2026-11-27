-- 002_types.sql
-- Create all ENUM types for Stylinger domain entities

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE public.user_role AS ENUM ('customer', 'merchant', 'admin');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'member_role') THEN
        CREATE TYPE public.member_role AS ENUM ('Owner', 'Manager', 'Staff');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'image_type') THEN
        CREATE TYPE public.image_type AS ENUM ('front', 'back', 'model', 'close-up', 'ai_processed', 'qr_preview');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'qr_status') THEN
        CREATE TYPE public.qr_status AS ENUM ('active', 'inactive', 'damaged');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'purchase_source') THEN
        CREATE TYPE public.purchase_source AS ENUM ('merchant', 'manual', 'camera', 'qr', 'marketplace');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'recommendation_source') THEN
        CREATE TYPE public.recommendation_source AS ENUM ('ai', 'rule_engine', 'stylist', 'marketplace', 'manual');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
        CREATE TYPE public.order_status AS ENUM ('Pending', 'Fulfilled', 'In store', 'Refunded');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE public.payment_status AS ENUM ('Unpaid', 'Paid', 'Refunded', 'Failed');
    END IF;
END $$;
