
-- Mesas da cafeteria
CREATE TABLE tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    number INTEGER NOT NULL UNIQUE CHECK (number > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pedidos
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_number INTEGER NOT NULL CHECK (daily_number > 0),
    order_date DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'America/Sao_Paulo')::DATE,

    origin VARCHAR(20) NOT NULL CHECK (
        origin IN ('totem', 'counter')
    ),

    service_type VARCHAR(20) NOT NULL CHECK (
        service_type IN ('counter', 'table')
    ),

    table_id UUID REFERENCES tables(id) ON DELETE RESTRICT,

    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (
        status IN (
            'open',
            'in_preparation',
            'ready',
            'completed',
            'cancelled'
        )
    ),

    created_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT orders_daily_number_unique
        UNIQUE (order_date, daily_number),

    CONSTRAINT orders_service_table_check CHECK (
        (service_type = 'table' AND table_id IS NOT NULL)
        OR
        (service_type = 'counter' AND table_id IS NULL)
    )
);

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

-- Itens dos pedidos
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,

    product_name VARCHAR(120) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0),

    is_cancelled BOOLEAN NOT NULL DEFAULT FALSE,
    cancellation_reason TEXT,
    cancelled_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    authorized_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    cancelled_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT order_items_cancellation_check CHECK (
        (
            is_cancelled = FALSE
            AND cancellation_reason IS NULL
            AND cancelled_by IS NULL
            AND authorized_by IS NULL
            AND cancelled_at IS NULL
        )
        OR
        (
            is_cancelled = TRUE
            AND cancellation_reason IS NOT NULL
            AND length(trim(cancellation_reason)) > 0
            AND cancelled_by IS NOT NULL
            AND cancelled_at IS NOT NULL
        )
    )
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Fotografia da receita utilizada em cada item
CREATE TABLE order_item_ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id UUID NOT NULL
        REFERENCES order_items(id) ON DELETE RESTRICT,

    ingredient_id UUID NOT NULL
        REFERENCES ingredients(id) ON DELETE RESTRICT,

    ingredient_name VARCHAR(120) NOT NULL,
    unit_code VARCHAR(10) NOT NULL
        REFERENCES measurement_units(code),

    quantity_per_unit NUMERIC(12, 3) NOT NULL
        CHECK (quantity_per_unit > 0),

    CONSTRAINT order_item_ingredients_unique
        UNIQUE (order_item_id, ingredient_id)
);

CREATE INDEX idx_order_item_ingredients_item
    ON order_item_ingredients(order_item_id);
