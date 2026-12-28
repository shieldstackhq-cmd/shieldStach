export function scoreAnswer(question: string, tenantHistory: string[]): { answer: string; score: number; source: "template" } {
  let score = 40; // base score

  // +20 if question contains framework keywords
  const keywords = ["access", "encryption", "backup", "incident", "policy"];
  const lowerQ = question.toLowerCase();
  for (const kw of keywords) {
    if (lowerQ.includes(kw)) {
      score += 20;
      break;
    }
  }

  // +20 if tenantHistory has similar question (Levenshtein < 0.3)
  if (tenantHistory && Array.isArray(tenantHistory) && tenantHistory.length > 0) {
    for (const prev of tenantHistory) {
      const distance = levenshteinDistance(lowerQ, prev.toLowerCase());
      if (distance < 0.3 * Math.max(lowerQ.length, prev.length || 1)) {
        score += 20;
        break;
      }
    }
  }

  // Generate a template answer based on the question
  const answer = `Based on standard security practices, ${question.toLowerCase().includes("access") ? "access controls are enforced via role-based permissions and MFA." : question.toLowerCase().includes("encryption") ? "encryption is configured for data at rest and in transit; replace this sentence with your actual controls before submitting." : question.toLowerCase().includes("backup") ? "automated daily backups are stored in a separate geographic region." : question.toLowerCase().includes("incident") ? "incident response procedures are documented and tested annually." : "policies are documented and reviewed quarterly."}`;

  // +20 if answer length > 50 chars
  if (answer.length > 50) {
    score += 20;
  }

  // Clamp 0-100
  score = Math.max(0, Math.min(100, score));

  return { answer, score, source: "template" };
}

// Simple Levenshtein distance
function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}
