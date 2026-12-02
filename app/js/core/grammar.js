// Padrões de erro comuns de brasileiros (base: skill "English Coaching" do tw93/waza)
// e checagem do que uma resposta livre deveria conter. Usado pelo Conversar e pela explicação do erro.
export const PATTERNS = [
  [/\bdiscuss(es|ed|ing)? about\b/i, "Preposição a mais", "discuss já inclui o 'sobre': we discussed the plan."],
  [/\bdepend(s|ed|ing)? of\b/i, "Preposição errada", "depend on, não depend of."],
  [/\bmarried with\b/i, "Preposição errada", "married to, não married with."],
  [/\bgood in\b(?! (the|a|an) )/i, "Preposição errada", "good at (bom em algo): good at math."],
  [/\b(I|you|we|they|he|she) (have|has) \d+ years\b/i, "Decalque do português", "Idade usa be: I'm 30 (years old)."],
  [/\bsince \d+ (years|months|days|weeks)\b/i, "for x since", "Período usa for: for 5 years. Since é para o ponto de início: since 2020."],
  [/\b(didn't|did not|doesn't|don't|did you|did he|did she|did they|did we) (went|saw|did|ate|came|took|made|had|was|were|liked|wanted|got|bought|said|told|found|left|met|knew|thought)\b/i, "Forma do verbo", "Depois de did/didn't/does/don't o verbo volta para a forma base: I didn't go, did you see."],
  [/\bmore (better|worse|bigger|easier|cheaper|faster)\b/i, "Comparativo duplo", "better/cheaper já são comparativos: tire o more."],
  [/\bmore (easy|cheap|big|fast|small|hard|nice|young|old|good)\b/i, "Comparativo", "Adjetivo curto ganha -er: easier, cheaper, bigger, faster, better."],
  [/\bexplain (me|him|her|us|them)\b/i, "Preposição faltando", "explain TO me: Can you explain it to me?"],
  [/\bsay (me|him|her|us|them)\b/i, "Verbo errado", "Com pessoa, use tell: tell me."],
  [/\b(he|she|it) don't\b/i, "Concordância", "he/she/it doesn't."],
  [/\b(he|she|it) have\b(?! to)/i, "Concordância", "he/she/it has."],
  [/\bI('m| am) agree\b/i, "Verbo", "agree já é verbo: I agree."],
  [/\b(make|made|making) a question\b/i, "Collocation", "ask a question."],
  [/\bprefer \w+ than\b/i, "Preposição errada", "prefer A to B."],
  [/\bpeople (is|was|has)\b/i, "Concordância", "people é plural: people are/were/have."],
  [/\b(informations|advices|furnitures|equipments|softwares|feedbacks)\b/i, "Substantivo incontável", "information, advice, software, feedback não têm plural."],
  [/\bgo(es|ing)? to home\b|\bwent to home\b/i, "Preposição a mais", "go home (sem to)."],
  [/\b(in|on) home\b/i, "Preposição", "em casa = at home (ou só home: I stayed home)."],
  [/\bin the weekend\b/i, "Preposição", "EUA: on the weekend."],
  [/\bassist(ed|ing)? (a |the )?(movie|film|game|series|show|tv)\b/i, "Falso cognato", "assistir = watch. Assist = ajudar."],
  [/^(is|was) (raining|cold|hot|late|early|sunny|hard|easy|important|possible)\b/i, "Sujeito faltando", "Inglês precisa de sujeito: It's raining, It's late."],
  [/\bwant(s|ed)? that (you|he|she|they|we|I)\b/i, "Estrutura", "want + pessoa + to: I want you to come."],
  [/\b(don't|didn't|doesn't|can't|won't|never)\b[^.?!]*\bnothing\b/i, "Dupla negação", "Com negativa use anything: I didn't do anything."],
  [/\benter(ed)? in\b(?! (a|the) (contest|competition|relationship))/i, "Preposição a mais", "enter the room (sem in)."],
  [/\barrive(d|s)? to\b/i, "Preposição", "arrive in (cidade/país) ou arrive at (lugar)."],
  [/\bif [^,.?!]* will\b/i, "Tempo verbal", "Depois de if, use presente: If it rains, we'll stay."],
  [/\b(I|we|they) (live|work|study|know) [^.?!]*\b(for|since) (\d+|one|two|three|four|five|six|seven|eight|nine|ten|many|a few|several) (years?|months?|weeks?)\b/i, "Present perfect", "Algo que começou no passado e continua: I've lived here for 5 years."],
  [/(^|[\s(])i([\s',.?!]|$)/, "Maiúscula", "O pronome I é sempre maiúsculo."],
];
const VOWEL_EXC = /^(hour|honest|honor|heir)/i;
const CONS_EXC = /^(uni|use|usu|one|once|eu|u\.s)/i;

export const articleIssues = (t) => {
  const out = [];
  for (const m of String(t).matchAll(/\b(a|an) ([A-Za-z][\w-]*)/gi)) {
    const art = m[1].toLowerCase(), w = m[2];
    const vowel = (/^[aeiou]/i.test(w) && !CONS_EXC.test(w)) || VOWEL_EXC.test(w);
    if (art === "a" && vowel) out.push(["Artigo", `an antes de som de vogal: an ${w}.`]);
    if (art === "an" && !vowel) out.push(["Artigo", `a antes de som de consoante: a ${w}.`]);
  }
  return out;
};

/** Erros conhecidos num texto livre: [[categoria, explicação], ...] */
export const findIssues = (text) => {
  const t = String(text).trim();
  const out = PATTERNS.filter(([rx]) => rx.test(t)).map(([, cat, fix]) => [cat, fix]);
  return out.concat(articleIssues(t));
};

export const NEEDS = {
  past: [/\b(was|were|did|went|had|got|made|took|saw|came|ran|found|said|told|left|met|bought|began|felt|kept|lost|thought|spent|sent|built|caught|chose|wrote|drove|gave|knew|became|broke|heard|paid|sat|slept|won|\w{2,}ed)\b/i, "Use o passado (went, was, worked...)."],
  future: [/\b(will|'ll|going to|gonna|won't)\b|\b(am|'m|are|'re|is|'s) \w+ing\b/i, "Fale do futuro (will, going to ou I'm + -ing)."],
  perfect: [/\b(have|has|'ve|haven't|hasn't|'s)( (never|always|already|just|ever|not|been))? (been|done|gone|seen|had|made|got|gotten|met|felt|kept|left|lost|bought|thought|taught|found|heard|read|run|won|sat|slept|spent|told|sent|built|caught|known|taken|given|eaten|written|driven|\w{2,}ed)\b/i, "Use present perfect (I've been, I've worked, has been...)."],
  question: [/\?/, "Faça uma pergunta (termine com ?)."],
  polite: [/\b(please|could|would|may|i'd like|thanks|thank you|sorry|excuse me|i'm afraid|perhaps|might)\b/i, "Seja educado (please, could, would, I'd like, I'm afraid...)."],
  cond: [/\b(if|would|'d|wish|rather|should have|could have|prefer)\b/i, "Use condicional (if, would, I'd, I wish...)."],
  reason: [/\b(because|since|so|as|that's why|due to|cause|'cause|unless|as long as)\b/i, "Dê um motivo (because, since, so...)."],
  opinion: [/\b(i think|in my opinion|i believe|i feel|i guess|i'd say|to me|personally|i see your point|it depends|i agree|i disagree|i don't think|i'm not sure|honestly)\b/i, "Deixe clara sua opinião (I think, In my opinion, I see your point, but...)."],
  number: [/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|noon|midnight|half|quarter)\b/i, "Inclua um número ou horário."],
};
const PAST_OF = { go: "went", eat: "ate", watch: "watched", play: "played", stay: "stayed", have: "had", see: "saw", do: "did",
  visit: "visited", meet: "met", work: "worked", study: "studied", take: "took", make: "made", get: "got", buy: "bought",
  come: "came", spend: "spent", read: "read", travel: "traveled" };

/** Avalia uma resposta livre do Conversar. */
export const analyzeAnswer = (text, turn = {}) => {
  const t = String(text).trim();
  const count = (t.match(/[A-Za-z']+/g) || []).length;
  const need = turn.need || [];
  const issues = findIssues(t);
  if (/[ãõçáéíóúâêô]/i.test(t)) issues.push(["Português no meio", "Tem palavra em português. Se não souber a palavra, descreva com outras (a thing for..., a kind of...)."]);
  if (need.includes("past")) {
    const m = t.match(/\b(I|we|he|she|they) (go|eat|watch|play|stay|have|see|do|visit|meet|work|study|take|make|get|buy|come|spend|read|travel)\b/i);
    if (m) issues.push(["Tempo verbal", `A pergunta é sobre o passado: "${m[0]}" → "${m[1]} ${PAST_OF[m[2].toLowerCase()]}".`]);
  }
  const needs = need.map((n) => ({ ok: NEEDS[n][0].test(t), msg: NEEDS[n][1] }));
  const tips = [];
  if (t && !/^[A-Z"]/.test(t)) tips.push("Comece a frase com letra maiúscula.");
  if (t && !/[.!?]$/.test(t)) tips.push("Termine com pontuação (. ! ?).");
  const short = count < 3;
  return { words: count, issues, needs, short, tips, ok: !short && !issues.length && needs.every((n) => n.ok) };
};
