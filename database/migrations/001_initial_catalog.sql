-- Unidades de medida utilizadas pelo sistema
CREATE TABLE measurement_units (
    code VARCHAR(10) PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    dimension VARCHAR(20) NOT NULL
        CHECK (dimension IN ('mass', 'volume', 'count'))
);

-- Produtos comercializados pela cafeteria
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL CHECK (price > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ingredientes e insumos utilizados nas receitas
CREATE TABLE ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    unit_code VARCHAR(10) NOT NULL
        REFERENCES measurement_units(code),
    current_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0,
    minimum_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0
        CHECK (minimum_quantity >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Relação entre produtos e ingredientes (receitas)
CREATE TABLE product_ingredients (
    product_id UUID NOT NULL
        REFERENCES products(id) ON DELETE RESTRICT,
    ingredient_id UUID NOT NULL
        REFERENCES ingredients(id) ON DELETE RESTRICT,
    quantity NUMERIC(12, 3) NOT NULL CHECK (quantity > 0),

    PRIMARY KEY (product_id, ingredient_id)
);

-- Unidades fixas do sistema
INSERT INTO measurement_units (code, name, dimension)
VALUES
    ('g', 'Grama', 'mass'),
    ('kg', 'Quilograma', 'mass'),
    ('ml', 'Mililitro', 'volume'),
    ('l', 'Litro', 'volume'),
    ('un', 'Unidade', 'count');
