-- Histórico de movimentações de estoque
CREATE TABLE stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    ingredient_id UUID NOT NULL
        REFERENCES ingredients(id) ON DELETE RESTRICT,

    quantity_delta NUMERIC(12, 3) NOT NULL
        CHECK (quantity_delta <> 0),

    movement_type VARCHAR(20) NOT NULL
        CHECK (
            movement_type IN (
                'entry',
                'consumption',
                'loss',
                'adjustment',
                'reversal'
            )
        ),

    reason TEXT NOT NULL,

    -- Origem da movimentação, quando relacionada a outro registro
    reference_type VARCHAR(30),
    reference_id UUID,

    -- Identificação de quem realizou a operação
    created_by UUID,

    -- Utilizado quando uma movimentação corrige outra
    reverses_movement_id UUID
        REFERENCES stock_movements(id) ON DELETE RESTRICT,

    -- Autorização excepcional para saldo negativo
    negative_stock_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    authorized_by UUID,
    authorization_reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Entradas aumentam o estoque
    CONSTRAINT stock_entry_positive
        CHECK (movement_type <> 'entry' OR quantity_delta > 0),

    -- Consumo e perdas reduzem o estoque
    CONSTRAINT stock_reduction_negative
        CHECK (
            movement_type NOT IN ('consumption', 'loss')
            OR quantity_delta < 0
        ),

    -- Reversões devem indicar a movimentação original
    CONSTRAINT stock_reversal_reference
        CHECK (
            (movement_type = 'reversal' AND reverses_movement_id IS NOT NULL)
            OR
            (movement_type <> 'reversal' AND reverses_movement_id IS NULL)
        ),

    -- A autorização excepcional exige responsável e justificativa
    CONSTRAINT stock_negative_authorization
        CHECK (
            (
                negative_stock_authorized = FALSE
                AND authorized_by IS NULL
                AND authorization_reason IS NULL
            )
            OR
            (
                negative_stock_authorized = TRUE
                AND authorized_by IS NOT NULL
                AND authorization_reason IS NOT NULL
                AND length(trim(authorization_reason)) > 0
            )
        )
);

-- Índice para consultar o histórico de um ingrediente
CREATE INDEX idx_stock_movements_ingredient
    ON stock_movements(ingredient_id, created_at DESC);

-- Índice para localizar movimentações pela origem
CREATE INDEX idx_stock_movements_reference
    ON stock_movements(reference_type, reference_id);
