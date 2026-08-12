import type { Card, Category } from "./aac-store";

export type TemplateFolder = {
  id: string;
  name: string;
  emoji: string;
  blurb: string;
};

/** Folders group templates so a whole set can be assigned to a child at once. */
export const TEMPLATE_FOLDERS: TemplateFolder[] = [
  {
    id: "everyday",
    name: "Everyday life",
    emoji: "🏠",
    blurb: "Core words, home routine and mealtimes.",
  },
  { id: "learning", name: "Learning", emoji: "🏫", blurb: "School, subjects and playtime." },
  { id: "health", name: "Health", emoji: "🩺", blurb: "Clinic visits, body parts and pain words." },
];

export type BoardTemplate = {
  id: string;
  /** TemplateFolder id this template belongs to. */
  folder: string;
  name: string;
  blurb: string;
  emoji: string;
  categories: Category[];
  cards: Card[];
  quickPhrases: { id: string; label: string; emoji: string }[];
};

const cat = (id: string, name: string, emoji: string, tone: string, color?: string): Category => ({
  id,
  name,
  emoji,
  tone,
  ...(color ? { color } : {}),
});

const c = (id: string, label: string, emoji: string, categoryId: string): Card => ({
  id,
  label,
  emoji,
  categoryId,
});

export const BOARD_TEMPLATES: BoardTemplate[] = [
  {
    id: "starter-core",
    folder: "everyday",
    name: "Starter core words",
    emoji: "🌱",
    blurb: "12 high-frequency core words — the calmest first board for a new communicator.",
    categories: [
      cat("core", "Core words", "⭐", "needs"),
      cat("feelings", "Feelings", "😊", "feelings"),
    ],
    cards: [
      c("t-i", "I", "🧒", "core"),
      c("t-want", "want", "💭", "core"),
      c("t-more", "more", "➕", "core"),
      c("t-stop", "stop", "✋", "core"),
      c("t-go", "go", "🏃", "core"),
      c("t-help", "help", "🆘", "core"),
      c("t-yes", "yes", "👍", "core"),
      c("t-no", "no", "👎", "core"),
      c("t-done", "finished", "✅", "core"),
      c("t-happy", "happy", "😊", "feelings"),
      c("t-sad", "sad", "😢", "feelings"),
      c("t-tired", "tired", "🥱", "feelings"),
    ],
    quickPhrases: [
      { id: "tq-yes", label: "yes", emoji: "👍" },
      { id: "tq-no", label: "no", emoji: "👎" },
      { id: "tq-help", label: "help me please", emoji: "🆘" },
    ],
  },
  {
    id: "mealtime",
    folder: "everyday",
    name: "Mealtime board",
    emoji: "🍽️",
    blurb: "Food, drink and table talk for breakfast, lunch and dinner routines.",
    categories: [
      cat("food", "Food & Drink", "🍎", "food"),
      cat("mealwords", "Meal words", "🍽️", "needs", "#f7e3c2"),
    ],
    cards: [
      c("m-eat", "eat", "🍽️", "food"),
      c("m-drink", "drink", "🥤", "food"),
      c("m-water", "water", "💧", "food"),
      c("m-milk", "milk", "🥛", "food"),
      c("m-rice", "rice", "🍚", "food"),
      c("m-bread", "bread", "🍞", "food"),
      c("m-fruit", "fruit", "🍎", "food"),
      c("m-snack", "snack", "🍪", "food"),
      c("m-more", "more please", "➕", "mealwords"),
      c("m-full", "I am full", "🙅", "mealwords"),
      c("m-hot", "too hot", "🥵", "mealwords"),
      c("m-yum", "yummy", "😋", "mealwords"),
    ],
    quickPhrases: [
      { id: "mq-hungry", label: "I am hungry", emoji: "🍎" },
      { id: "mq-thirsty", label: "I am thirsty", emoji: "💧" },
      { id: "mq-done", label: "all done", emoji: "✅" },
    ],
  },
  {
    id: "school-day",
    folder: "learning",
    name: "School day",
    emoji: "🏫",
    blurb: "Classroom needs, subjects and playtime for school hours.",
    categories: [
      cat("school", "School", "📚", "school"),
      cat("subjects", "Subjects", "🧮", "school", "#d9e8c9"),
      cat("play", "Play", "🎨", "play"),
    ],
    cards: [
      c("sd-book", "book", "📖", "school"),
      c("sd-write", "write", "✏️", "school"),
      c("sd-teacher", "teacher", "👩‍🏫", "school"),
      c("sd-bathroom", "bathroom", "🚽", "school"),
      c("sd-break", "break", "⏸️", "school"),
      c("sd-help", "I need help", "🆘", "school"),
      c("sd-maths", "maths", "🧮", "subjects"),
      c("sd-science", "science", "🔬", "subjects"),
      c("sd-art", "art", "🎨", "subjects"),
      c("sd-music", "music", "🎵", "subjects"),
      c("sd-sport", "sport", "⚽", "subjects"),
      c("sd-reading", "reading", "📗", "subjects"),
      c("sd-outside", "outside", "🌳", "play"),
      c("sd-friend", "friend", "🧑‍🤝‍🧑", "play"),
      c("sd-game", "game", "🎮", "play"),
    ],
    quickPhrases: [
      { id: "sq-help", label: "I need help", emoji: "🆘" },
      { id: "sq-toilet", label: "I need the bathroom", emoji: "🚽" },
      { id: "sq-break", label: "I need a break", emoji: "⏸️" },
    ],
  },
  {
    id: "medical",
    folder: "health",
    name: "Clinic & health visit",
    emoji: "🩺",
    blurb: "Body parts, pain words and clinic vocabulary for appointments.",
    categories: [
      cat("body", "Body & Health", "🩺", "food", "#f6d6d0"),
      cat("pain", "How it feels", "🤕", "feelings", "#f8d9e7"),
    ],
    cards: [
      c("md-head", "head", "🧠", "body"),
      c("md-tummy", "tummy", "🫃", "body"),
      c("md-ear", "ear", "👂", "body"),
      c("md-throat", "throat", "🗣️", "body"),
      c("md-hand", "hand", "✋", "body"),
      c("md-leg", "leg", "🦵", "body"),
      c("md-hurt", "it hurts", "🤕", "pain"),
      c("md-little", "a little", "🤏", "pain"),
      c("md-lot", "a lot", "🔴", "pain"),
      c("md-scared", "I am scared", "😨", "pain"),
      c("md-sick", "I feel sick", "🤢", "pain"),
      c("md-better", "I feel better", "🙂", "pain"),
    ],
    quickPhrases: [
      { id: "hq-hurt", label: "it hurts here", emoji: "🤕" },
      { id: "hq-stop", label: "please stop", emoji: "✋" },
      { id: "hq-mum", label: "I want my mum", emoji: "👩" },
    ],
  },
  {
    id: "home-routine",
    folder: "everyday",
    name: "Home routine",
    emoji: "🏠",
    blurb: "Morning to bedtime routine cards with everyday needs.",
    categories: [
      cat("routine", "Daily Routine", "🕒", "needs", "#d3e8ea"),
      cat("needs", "Needs", "🙋", "needs"),
      cat("people", "People", "👨‍👩‍👧", "people"),
    ],
    cards: [
      c("hr-wake", "wake up", "🌅", "routine"),
      c("hr-brush", "brush teeth", "🪥", "routine"),
      c("hr-dress", "get dressed", "👕", "routine"),
      c("hr-bath", "bath", "🛁", "routine"),
      c("hr-tv", "watch tv", "📺", "routine"),
      c("hr-bed", "bedtime", "🛏️", "routine"),
      c("hr-water", "water", "💧", "needs"),
      c("hr-toilet", "toilet", "🚻", "needs"),
      c("hr-hug", "hug", "🤗", "needs"),
      c("hr-help", "help", "🆘", "needs"),
      c("hr-mom", "mom", "👩", "people"),
      c("hr-dad", "dad", "👨", "people"),
    ],
    quickPhrases: [
      { id: "rq-tired", label: "I am tired", emoji: "🥱" },
      { id: "rq-again", label: "again", emoji: "🔁" },
      { id: "rq-thanks", label: "thank you", emoji: "🙏" },
    ],
  },
];

export function templatesInFolder(folderId: string): BoardTemplate[] {
  return BOARD_TEMPLATES.filter((t) => t.folder === folderId);
}

/** Merge every template in a folder into one combined board. */
export function mergeFolder(folderId: string) {
  const list = templatesInFolder(folderId);
  const categories: Category[] = [];
  const cards: Card[] = [];
  const quickPhrases: { id: string; label: string; emoji: string }[] = [];
  for (const t of list) {
    for (const c of t.categories) if (!categories.some((x) => x.id === c.id)) categories.push(c);
    for (const c of t.cards) if (!cards.some((x) => x.id === c.id)) cards.push(c);
    for (const q of t.quickPhrases)
      if (!quickPhrases.some((x) => x.id === q.id)) quickPhrases.push(q);
  }
  return { categories, cards, quickPhrases };
}
