export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  planets: {
    Tables: {
      planets: {
        Row: {
          slug: string;
          position: number;
          name_en: string;
          name_ar: string;
          colour: string;
          surface: string;
          radius_km: number;
          rotation: number;
          rotation_unit: 'hours' | 'days';
          revolution: number;
          revolution_unit: 'days' | 'years';
          celsius: number;
          gravity: number;
          overview_en: string;
          structure_en: string;
          surface_en: string;
          overview_ar: string;
          structure_ar: string;
          surface_ar: string;
          overview_source: string;
          structure_source: string;
          surface_source: string;
          day_hours: number;
          year_days: number;
        };
        Insert: {
          slug: string;
          position: number;
          name_en: string;
          name_ar: string;
          colour: string;
          surface: string;
          radius_km: number;
          rotation: number;
          rotation_unit: 'hours' | 'days';
          revolution: number;
          revolution_unit: 'days' | 'years';
          celsius: number;
          gravity: number;
          overview_en: string;
          structure_en: string;
          surface_en: string;
          overview_ar: string;
          structure_ar: string;
          surface_ar: string;
          overview_source: string;
          structure_source: string;
          surface_source: string;
          day_hours?: number;
          year_days?: number;
        };
        Update: {
          slug?: string;
          position?: number;
          name_en?: string;
          name_ar?: string;
          colour?: string;
          surface?: string;
          radius_km?: number;
          rotation?: number;
          rotation_unit?: 'hours' | 'days';
          revolution?: number;
          revolution_unit?: 'days' | 'years';
          celsius?: number;
          gravity?: number;
          overview_en?: string;
          structure_en?: string;
          surface_en?: string;
          overview_ar?: string;
          structure_ar?: string;
          surface_ar?: string;
          overview_source?: string;
          structure_source?: string;
          surface_source?: string;
          day_hours?: number;
          year_days?: number;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          round: string;
          n: number;
          kind: string;
          picture: string | null;
          choices: string[];
          answer: string;
          picked: string | null;
          asked_at: string | null;
          points: number | null;
        };
        Insert: {
          round: string;
          n: number;
          kind: string;
          picture?: string | null;
          choices: string[];
          answer: string;
          picked?: string | null;
          asked_at?: string | null;
          points?: number | null;
        };
        Update: {
          round?: string;
          n?: number;
          kind?: string;
          picture?: string | null;
          choices?: string[];
          answer?: string;
          picked?: string | null;
          asked_at?: string | null;
          points?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'questions_round_fkey';
            columns: ['round'];
            isOneToOne: false;
            referencedRelation: 'rounds';
            referencedColumns: ['id'];
          },
        ];
      };
      rounds: {
        Row: {
          id: string;
          user_id: string;
          name: string | null;
          score: number;
          correct: number;
          started_at: string;
          finished_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          name?: string | null;
          score?: number;
          correct?: number;
          started_at?: string;
          finished_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string | null;
          score?: number;
          correct?: number;
          started_at?: string;
          finished_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      answer: {
        Args: { p_round: string; p_n: number; p_pick: string };
        Returns: {
          answer: string;
          points: number;
          score: number;
          correct: number;
          is_over: boolean;
        }[];
      };
      ask: {
        Args: { p_round: string };
        Returns: {
          n: number;
          kind: string;
          picture: string;
          choices: string[];
          seconds_left: number;
        }[];
      };
      board: {
        Args: never;
        Returns: {
          place: number;
          name: string;
          score: number;
          correct: number;
          is_mine: boolean;
        }[];
      };
      play: {
        Args: never;
        Returns: string;
      };
      sign: {
        Args: { p_round: string; p_name: string };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
