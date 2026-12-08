CREATE TABLE IF NOT EXISTS travelers (
    user_id          INTEGER PRIMARY KEY,
    age              SMALLINT NOT NULL,
    sex              TEXT NOT NULL,
    drinks           SMALLINT,
    smokes           SMALLINT,
    education_level  SMALLINT,
    diet_strictness  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS availability (
    user_id      INTEGER NOT NULL,
    saved_on     DATE NOT NULL,
    free_tonight BOOLEAN NOT NULL,
    time_window  TEXT,
    PRIMARY KEY (user_id, saved_on)
);
