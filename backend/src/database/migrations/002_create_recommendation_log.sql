-- Migration 002: Create recommendation_log table
-- Episodic memory for meal suggestions + guardrail decisions
-- Logs all 5 guardrail checks (allergy, macro, budget, timeline, nutrition)

CREATE TABLE IF NOT EXISTS recommendation_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    meal_id VARCHAR(255),
    meal_title VARCHAR(500) NOT NULL,
    guardrail_checks JSONB NOT NULL,
    accepted BOOLEAN DEFAULT FALSE,
    user_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_recommendation_log_user_id ON recommendation_log(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_log_user_created ON recommendation_log(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_recommendation_log_accepted ON recommendation_log(user_id, accepted);

CREATE TRIGGER update_recommendation_log_updated_at BEFORE UPDATE ON recommendation_log
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
