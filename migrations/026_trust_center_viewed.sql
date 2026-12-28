-- Migration 026: Add trust_center_viewed event type to trust_events check constraint
-- This supports the Trust Center deflect counter feature.

-- Drop the existing check constraint
ALTER TABLE trust_events DROP CONSTRAINT IF EXISTS trust_events_event_type_check;

-- Re-add with the new event type
ALTER TABLE trust_events ADD CONSTRAINT trust_events_event_type_check
  CHECK (event_type IN ('scan_created', 'finding_added', 'answer_saved', 'task_completed', 'trust_center_viewed'));