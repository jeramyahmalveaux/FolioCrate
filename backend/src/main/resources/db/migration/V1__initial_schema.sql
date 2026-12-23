CREATE TABLE public.users (
    id UUID NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,

    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT uk6dotkott2kjsp8vw4d0m25fb7 UNIQUE (email)
);

CREATE TABLE public.document (
    id UUID NOT NULL,
    content_type VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    size_bytes BIGINT NOT NULL,
    uploaded_at TIMESTAMP(6) WITHOUT TIME ZONE NOT NULL,
    storage_key VARCHAR(255),
    owner_id UUID,

    CONSTRAINT document_pkey PRIMARY KEY (id),
    CONSTRAINT fkh6xj9lv3vi3e1t5gj4mfpwjgy FOREIGN KEY (owner_id) REFERENCES public.users(id)
);