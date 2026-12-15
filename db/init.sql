CREATE TABLE IF NOT EXISTS wedstrijden (
    id            SERIAL PRIMARY KEY,
    datum         DATE        NOT NULL,
    tegenstander  VARCHAR(60) NOT NULL,
    competitie    VARCHAR(40) NOT NULL,
    thuis         BOOLEAN     NOT NULL DEFAULT TRUE,
    goals_voor    SMALLINT    NOT NULL CHECK (goals_voor BETWEEN 0 AND 20),
    goals_tegen   SMALLINT    NOT NULL CHECK (goals_tegen BETWEEN 0 AND 20),
    cijfer        SMALLINT    NOT NULL CHECK (cijfer BETWEEN 1 AND 10),
    aangemaakt_op TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO wedstrijden (datum, tegenstander, competitie, thuis, goals_voor, goals_tegen, cijfer) VALUES
    ('2026-10-19', 'Trabzonspor', 'Süper Lig', FALSE, 0, 2, 2),
    ('2026-09-17', 'Marseille', 'Europa League', TRUE, 4, 1, 9),
    ('2026-11-30', 'Galatasaray', 'Süper Lig', TRUE, 1, 1, 5);
