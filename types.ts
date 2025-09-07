export interface Character {
  name: string;
  description: string;
}

export interface Scene {
  scene_number: number;
  description: string;
  image_prompt: string;
  imageUrl?: string;
  imageIsGenerating?: boolean;
}

export interface Story {
  title: string;
  characters: Character[];
  scenes: Scene[];
  story_text: string[];
}
