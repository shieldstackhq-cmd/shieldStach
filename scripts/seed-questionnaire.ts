interface SeedQuestion {
  question_text: string;
  framework: string;
  template_answer: string;
  starter_score: number;
}

const questions: SeedQuestion[] = [
  // SOC2 (17 questions)
  { question_text: "How do you manage user access to production systems?", framework: "soc2", template_answer: "Access is managed via role-based permissions with MFA enforced for all production access.", starter_score: 80 },
  { question_text: "What encryption standards do you use for data at rest?", framework: "soc2", template_answer: "Data at rest is encrypted by our hosting provider. [Replace with your actual encryption controls before submitting.]", starter_score: 85 },
  { question_text: "How do you handle data backup and recovery?", framework: "soc2", template_answer: "Automated daily backups are stored in a separate geographic region with quarterly restore testing.", starter_score: 75 },
  { question_text: "Do you have an incident response plan?", framework: "soc2", template_answer: "Yes, incident response procedures are documented and tested annually.", starter_score: 70 },
  { question_text: "What is your information security policy?", framework: "soc2", template_answer: "Information security policies are documented, reviewed quarterly, and distributed to all employees.", starter_score: 75 },
  { question_text: "How do you monitor for security events?", framework: "soc2", template_answer: "Security events are monitored via centralized logging and alerting with 24/7 coverage.", starter_score: 80 },
  { question_text: "Do you perform vulnerability scanning?", framework: "soc2", template_answer: "Automated vulnerability scanning is performed weekly on all production systems.", starter_score: 85 },
  { question_text: "How do you handle third-party vendor security?", framework: "soc2", template_answer: "Vendors are assessed annually with security questionnaires and contractual security requirements.", starter_score: 70 },
  { question_text: "What is your change management process?", framework: "soc2", template_answer: "All production changes require peer review and approval via pull request workflow.", starter_score: 85 },
  { question_text: "How do you ensure data integrity?", framework: "soc2", template_answer: "Data integrity is ensured via checksums, audit logs, and database constraints.", starter_score: 75 },
  { question_text: "Do you have a business continuity plan?", framework: "soc2", template_answer: "Business continuity plan is documented and tested annually with failover procedures.", starter_score: 70 },
  { question_text: "How do you manage employee access offboarding?", framework: "soc2", template_answer: "Access is revoked within 24 hours of employee departure via automated offboarding checklist.", starter_score: 80 },
  { question_text: "What logging and audit trails do you maintain?", framework: "soc2", template_answer: "Comprehensive audit logs are maintained for all user actions and system events.", starter_score: 80 },
  { question_text: "How do you protect against unauthorized access?", framework: "soc2", template_answer: "Unauthorized access is prevented via MFA, IP allowlisting, and rate limiting.", starter_score: 85 },
  { question_text: "Do you conduct security awareness training?", framework: "soc2", template_answer: "Annual security awareness training is mandatory for all employees.", starter_score: 75 },
  { question_text: "How do you handle data retention and disposal?", framework: "soc2", template_answer: "Data retention policy defines retention periods; data is securely deleted after expiration.", starter_score: 70 },
  { question_text: "What is your password policy?", framework: "soc2", template_answer: "Passwords must be 12+ characters with complexity requirements; MFA is required.", starter_score: 80 },

  // GDPR (17 questions)
  { question_text: "How do you obtain consent for data collection?", framework: "gdpr", template_answer: "Consent is obtained via explicit opt-in with clear purpose description.", starter_score: 80 },
  { question_text: "What is your data retention policy?", framework: "gdpr", template_answer: "Data is retained only as long as necessary for the stated purpose, then securely deleted.", starter_score: 75 },
  { question_text: "How do you handle data subject access requests?", framework: "gdpr", template_answer: "DSARs are processed within 30 days via automated data export workflow.", starter_score: 80 },
  { question_text: "How do you ensure data portability?", framework: "gdpr", template_answer: "Users can export their data in machine-readable format (JSON/CSV) at any time.", starter_score: 75 },
  { question_text: "What is your breach notification process?", framework: "gdpr", template_answer: "Breaches are reported to supervisory authority within 72 hours and affected users without undue delay.", starter_score: 85 },
  { question_text: "How do you handle data deletion requests?", framework: "gdpr", template_answer: "Right to erasure requests are processed within 30 days with cascading deletion.", starter_score: 80 },
  { question_text: "Do you use data processors?", framework: "gdpr", template_answer: "All data processors have signed Data Processing Agreements (DPAs).", starter_score: 75 },
  { question_text: "How do you protect personal data during transfer?", framework: "gdpr", template_answer: "Personal data transfers use TLS 1.3 and are limited to approved jurisdictions.", starter_score: 80 },
  { question_text: "What is your lawful basis for processing?", framework: "gdpr", template_answer: "Processing is based on legitimate interest with documented balancing tests.", starter_score: 70 },
  { question_text: "How do you minimize data collection?", framework: "gdpr", template_answer: "Only data necessary for the stated purpose is collected; data minimization is reviewed quarterly.", starter_score: 75 },
  { question_text: "Do you conduct DPIAs?", framework: "gdpr", template_answer: "DPIAs are conducted for high-risk processing activities before deployment.", starter_score: 70 },
  { question_text: "How do you handle children's data?", framework: "gdpr", template_answer: "Age verification is required; parental consent is obtained for users under 16.", starter_score: 70 },
  { question_text: "What is your privacy policy?", framework: "gdpr", template_answer: "Privacy policy is clear, accessible, and updated regularly to reflect data practices.", starter_score: 75 },
  { question_text: "How do you ensure data accuracy?", framework: "gdpr", template_answer: "Users can update their data at any time; corrections are processed within 7 days.", starter_score: 75 },
  { question_text: "Do you have a DPO?", framework: "gdpr", template_answer: "A Data Protection Officer is appointed and contactable via privacy@company.com.", starter_score: 70 },
  { question_text: "How do you handle international data transfers?", framework: "gdpr", template_answer: "International transfers use Standard Contractual Clauses (SCCs) with adequacy assessments.", starter_score: 75 },
  { question_text: "What is your data encryption policy?", framework: "gdpr", template_answer: "Personal data is encrypted in transit and at rest. [Replace with your actual encryption controls before submitting.]", starter_score: 85 },

  // HIPAA (16 questions)
  { question_text: "How do you protect PHI?", framework: "hipaa", template_answer: "PHI is encrypted at rest and in transit; access is restricted via role-based permissions.", starter_score: 85 },
  { question_text: "Do you have a BAA?", framework: "hipaa", template_answer: "Business Associate Agreements are signed with all vendors handling PHI.", starter_score: 80 },
  { question_text: "How do you handle PHI breach notification?", framework: "hipaa", template_answer: "Breaches are reported to HHS within 60 days and affected individuals without unreasonable delay.", starter_score: 85 },
  { question_text: "What is your access control policy for PHI?", framework: "hipaa", template_answer: "Access to PHI is limited to minimum necessary; audit logs track all access.", starter_score: 80 },
  { question_text: "How do you ensure PHI integrity?", framework: "hipaa", template_answer: "PHI integrity is ensured via checksums, audit trails, and automated validation.", starter_score: 75 },
  { question_text: "Do you have a security risk assessment?", framework: "hipaa", template_answer: "Annual security risk assessments are conducted and documented.", starter_score: 75 },
  { question_text: "How do you train employees on HIPAA?", framework: "hipaa", template_answer: "Annual HIPAA training is mandatory for all employees handling PHI.", starter_score: 75 },
  { question_text: "What is your contingency plan?", framework: "hipaa", template_answer: "Contingency plan includes data backup, disaster recovery, and emergency mode operations.", starter_score: 70 },
  { question_text: "How do you handle PHI disposal?", framework: "hipaa", template_answer: "PHI is securely disposed of via cryptographic erasure and physical destruction.", starter_score: 80 },
  { question_text: "Do you have audit controls?", framework: "hipaa", template_answer: "Hardware, software, and procedural mechanisms record and examine PHI access.", starter_score: 80 },
  { question_text: "How do you ensure transmission security?", framework: "hipaa", template_answer: "PHI transmission is encrypted via TLS 1.3 and VPN for internal networks.", starter_score: 85 },
  { question_text: "What is your physical safeguard policy?", framework: "hipaa", template_answer: "Physical access to systems is restricted via badge access and video monitoring.", starter_score: 75 },
  { question_text: "How do you handle minimum necessary PHI?", framework: "hipaa", template_answer: "PHI access is limited to the minimum necessary for the intended purpose.", starter_score: 80 },
  { question_text: "Do you have a privacy officer?", framework: "hipaa", template_answer: "A designated Privacy Officer oversees HIPAA compliance and handles complaints.", starter_score: 70 },
  { question_text: "How do you manage PHI access logs?", framework: "hipaa", template_answer: "Access logs are maintained for 6 years and reviewed monthly.", starter_score: 75 },
  { question_text: "What is your encryption standard for PHI?", framework: "hipaa", template_answer: "PHI encryption controls are configured by our team. [Replace with your actual encryption controls before submitting.]", starter_score: 85 },
];

console.log(JSON.stringify(questions, null, 2));
console.log(`\nTotal questions: ${questions.length}`);
console.log(`SOC2: ${questions.filter(q => q.framework === "soc2").length}`);
console.log(`GDPR: ${questions.filter(q => q.framework === "gdpr").length}`);
console.log(`HIPAA: ${questions.filter(q => q.framework === "hipaa").length}`);