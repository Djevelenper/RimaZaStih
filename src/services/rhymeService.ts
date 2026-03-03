export interface RhymeResult {
  word: string;
  syllables: number;
}

export async function findRhymes(word: string): Promise<RhymeResult[]> {
  try {
    const response = await fetch(`/api/rhymes?word=${encodeURIComponent(word)}`);
    if (!response.ok) {
      throw new Error("Network response was not ok");
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching rhymes from API:", error);
    return [];
  }
}
