CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    payment_method VARCHAR(20) NOT NULL
        CHECK (payment_method IN ('cash', 'pix', 'card')),

    amount NUMERIC(10, 2) NOT NULL
        CHECK (amount > 0),

    amount_received NUMERIC(10, 2),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'failed')),

    gateway_reference TEXT,

    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT payment_received_amount_check CHECK (
        (
            payment_method = 'cash'
            AND amount_received IS NOT NULL
            AND amount_received >= amount
        )
        OR
        (
            payment_method IN ('pix', 'card')
            AND amount_received IS NULL
        )
    )
);

CREATE INDEX idx_payments_order_id
    ON payments(order_id);

CREATE INDEX idx_payments_order_status
    ON payments(order_id, status);