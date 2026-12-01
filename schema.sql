CREATE TABLE IF NOT EXISTS travelers (
    user_id          INTEGER PRIMARY KEY,
    age              SMALLINT NOT NULL,
    sex              TEXT NOT NULL,
    drinks           SMALLINT,
    smokes           SMALLINT,
    education_level  SMALLINT,
    diet_strictness  TEXT NOT NULL
);
