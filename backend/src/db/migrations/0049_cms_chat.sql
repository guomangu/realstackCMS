CREATE TABLE cms_chat_rooms(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),site_id uuid NOT NULL,slug text NOT NULL,title text NOT NULL,status text NOT NULL DEFAULT 'open' CHECK(status IN('open','closed')),created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(site_id,slug));
CREATE TABLE cms_chat_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),site_id uuid NOT NULL,room_id uuid NOT NULL,sender_name text NOT NULL,body text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX cms_chat_messages_room_created_idx ON cms_chat_messages(room_id,created_at);
