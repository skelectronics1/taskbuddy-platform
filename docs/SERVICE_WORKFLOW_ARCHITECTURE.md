# TaskBuddy Service Workflow Architecture

## Goal
Keep the Services section extensible without hard-coding each service's booking flow into the Customer, Partner, or Founder app.

## Current implementation boundary
This foundation introduces versioned workflow configuration and booking-time snapshots only. It does **not** decide or activate any service-specific workflow, required fields, pricing, Partner eligibility, documents, or operational rules. Those remain pending the user's later service-by-service approval.

## Data contract
- `service_categories.workflow_config`: JSON object describing a service's future configurable workflow.
- `service_categories.workflow_version`: positive integer; increment when an approved workflow changes.
- `bookings.service_workflow_config_snapshot`: server-captured copy of the active workflow config at booking creation.
- `bookings.service_workflow_version`: version captured at booking creation.
- `bookings.service_form_data`: structured customer input governed by that service's approved workflow config.

## Safety properties
- Existing service categories and booking rows are preserved.
- Existing booking fields and `scope_snapshot` remain intact.
- A booking trigger overwrites client-supplied workflow config/version with the active database configuration.
- Historical bookings retain the configuration version and snapshot they were created against.
- The database rejects non-object JSON config/form payloads.
- No new public table or broad client permissions are introduced.

## Future workflow configuration contract
When the user later approves service-specific workflows, define a versioned JSON contract with:
- schema version and workflow version;
- ordered steps and sections;
- field identifiers, input types, labels, required/optional status, validation constraints;
- document/photo/video requirements;
- service-specific eligibility requirements;
- rule references and approval state;
- booking-stage transitions and Partner-side instructions.

The Customer, Partner, and Founder apps should render/validate this configuration through shared components. The server must independently validate submitted fields and enforce eligibility; client-side validation is never authoritative.

## Change management
1. Draft a workflow configuration without activating it.
2. Validate the configuration and referenced rules.
3. Obtain explicit Founder approval.
4. Publish a new workflow version.
5. New bookings capture the new version; existing bookings keep their original snapshot.
6. Test existing service flows before rollout.

## Explicitly deferred
Service-specific operational workflows and policies remain deferred until the user decides them. Do not infer them from the existing preview cards or guide text.
