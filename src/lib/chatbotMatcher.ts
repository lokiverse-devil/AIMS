import chatbotData from "@/lib/chatbotData.json";

export interface FaqEntry {
  id: string;
  keywords: string[];
  question: string;
  answer: string;
  video?: string;
  videoLabel?: string;
  link?: string;
  linkLabel?: string;
}

export interface BotMatchResponse {
  text: string;
  video?: string;
  videoLabel?: string;
  link?: string;
  linkLabel?: string;
}

const STOP_WORDS = new Set([
  "who",
  "is",
  "are",
  "was",
  "were",
  "the",
  "of",
  "in",
  "on",
  "at",
  "for",
  "to",
  "a",
  "an",
  "my",
  "me",
  "i",
  "we",
  "you",
  "your",
  "do",
  "does",
  "can",
  "could",
  "would",
  "please",
  "tell",
  "about",
  "know",
  "get",
  "find",
  "want",
  "give",
  "show",
  "with",
  "where",
]);

const BRANCH_KEYWORDS: Record<"cse" | "it" | "elex", string[]> = {
  cse: ["cse", "computer science"],
  it: ["it", "information technology"],
  elex: ["elex", "electronics", "electronic", "ece"],
};

const MATCH_THRESHOLD = 70;

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(normalized: string): string[] {
  return normalized ? normalized.split(" ") : [];
}

function meaningfulTokens(tokens: string[]): string[] {
  const filtered = tokens.filter((t) => !STOP_WORDS.has(t));
  return filtered.length > 0 ? filtered : tokens;
}

/**
 * Optimal string alignment (restricted Damerau-Levenshtein) distance.
 * Treats adjacent character transpositions (e.g. "hdo" <-> "hod") as distance 1.
 */
function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }

  return dp[m][n];
}

function tokenSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const minLen = Math.min(a.length, b.length);
  const maxLen = Math.max(a.length, b.length);

  // Prevent 1-2 char tokens ("it", "hi") from fuzzy-matching unrelated short words ("is", "in")
  if (minLen <= 2 && maxLen <= 2) return 0;

  const dist = damerauLevenshtein(a, b);
  if (maxLen === 3) {
    // Allow 1-edit typo on 3-letter words like "hod" <-> "hdo" or "lab" <-> "lba"
    return dist === 1 && minLen >= 2 ? 0.82 : 0;
  }
  if (maxLen === 4) {
    return dist === 1 ? 0.78 : 0;
  }

  const sim = 1 - dist / maxLen;
  return sim >= 0.78 ? sim : 0;
}

function detectBranches(normalized: string, tokens: string[]): Set<string> {
  const found = new Set<string>();
  const tokenSet = new Set(tokens);
  for (const [branch, aliases] of Object.entries(BRANCH_KEYWORDS)) {
    for (const alias of aliases) {
      if (alias.includes(" ")) {
        if (normalized.includes(alias)) found.add(branch);
      } else if (tokenSet.has(alias)) {
        found.add(branch);
      }
    }
  }
  return found;
}

function faqBranch(faqId: string): string | null {
  if (faqId.startsWith("cse_")) return "cse";
  if (faqId.startsWith("it_")) return "it";
  if (faqId.startsWith("elex_")) return "elex";
  return null;
}

function scorePhrase(
  userNorm: string,
  userTokens: string[],
  phrase: string
): number {
  const phraseNorm = normalizeText(phrase);
  if (!phraseNorm) return 0;

  const phraseTokens = tokenize(phraseNorm);
  const paddedUser = ` ${userNorm} `;
  const paddedPhrase = ` ${phraseNorm} `;

  // Whole-word / whole-phrase containment (avoids "it" matching "visit")
  if (paddedUser.includes(paddedPhrase)) {
    return 88 + Math.min(12, phraseTokens.length * 3);
  }

  const targetTokens = meaningfulTokens(phraseTokens);
  const queryTokens = meaningfulTokens(userTokens);
  if (targetTokens.length === 0 || queryTokens.length === 0) return 0;

  let simSum = 0;
  let matchedCount = 0;

  for (const tt of targetTokens) {
    let bestTokenSim = 0;
    for (const qt of queryTokens) {
      const sim = tokenSimilarity(tt, qt);
      if (sim > bestTokenSim) bestTokenSim = sim;
    }
    if (bestTokenSim > 0) {
      matchedCount++;
      simSum += bestTokenSim;
    }
  }

  if (matchedCount === 0) return 0;

  // Require strong token coverage of the keyword/phrase
  const coverage = simSum / targetTokens.length;
  const minRequiredMatches =
    targetTokens.length <= 2
      ? targetTokens.length
      : Math.ceil(targetTokens.length * 0.65);

  if (matchedCount < minRequiredMatches || coverage < 0.72) {
    return 0;
  }

  // Reward both coverage accuracy and phrase specificity (number of matched tokens)
  return coverage * 84 + Math.min(14, matchedCount * 4);
}

export function matchChatbotFaq(input: string): BotMatchResponse {
  const faqs = (chatbotData.faqs as FaqEntry[]) || [];
  const defaultResponse =
    chatbotData.defaultResponse ||
    "I was unable to find a relevant answer for your query.";

  const userNorm = normalizeText(input);
  if (!userNorm) {
    return { text: defaultResponse };
  }

  const userTokens = tokenize(userNorm);
  const userBranches = detectBranches(userNorm, userTokens);

  let bestFaq: FaqEntry | null = null;
  let bestScore = 0;

  for (const faq of faqs) {
    let faqBest = 0;

    for (const kw of faq.keywords) {
      const s = scorePhrase(userNorm, userTokens, kw);
      if (s > faqBest) faqBest = s;
    }

    const qScore = scorePhrase(userNorm, userTokens, faq.question) * 0.96;
    if (qScore > faqBest) faqBest = qScore;

    // Penalize cross-branch answers when user explicitly named another branch
    const targetBranch = faqBranch(faq.id);
    if (
      targetBranch &&
      userBranches.size > 0 &&
      !userBranches.has(targetBranch)
    ) {
      faqBest -= 40;
    }

    if (faqBest > bestScore) {
      bestScore = faqBest;
      bestFaq = faq;
    }
  }

  if (bestFaq && bestScore >= MATCH_THRESHOLD) {
    return {
      text: bestFaq.answer,
      video: bestFaq.video,
      videoLabel: bestFaq.videoLabel,
      link: bestFaq.link,
      linkLabel: bestFaq.linkLabel,
    };
  }

  return { text: defaultResponse };
}
