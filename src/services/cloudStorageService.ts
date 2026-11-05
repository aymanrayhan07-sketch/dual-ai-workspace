import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { ConversationSession, ChatMessage, SharedProjectContext } from '../types';

export interface CloudConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

const CONFIG_STORAGE_KEY = 'dual_ai_cloud_config';

export class CloudStorageService {
  private static client: SupabaseClient | null = null;

  /**
   * Loads saved cloud configuration (URL and anon key)
   */
  static getConfig(): CloudConfig {
    try {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('Failed to read cloud config:', e);
    }
    // Default placeholders
    return {
      supabaseUrl: 'https://xyzcompany.supabase.co',
      supabaseAnonKey: '',
    };
  }

  /**
   * Saves cloud configuration
   */
  static saveConfig(config: CloudConfig): void {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
      // Re-initialize client
      this.initClient(config);
    } catch (e) {
      console.error('Failed to save cloud config:', e);
    }
  }

  /**
   * Initializes or returns the Supabase client
   */
  static getClient(): SupabaseClient | null {
    if (!this.client) {
      const config = this.getConfig();
      if (config.supabaseUrl && config.supabaseAnonKey) {
        this.initClient(config);
      }
    }
    return this.client;
  }

  private static initClient(config: CloudConfig): void {
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      this.client = null;
      return;
    }
    try {
      this.client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      });
    } catch (e) {
      console.error('Failed to initialize Supabase client:', e);
      this.client = null;
    }
  }

  // ==========================================
  // AUTHENTICATION METHODS
  // ==========================================

  static async signUp(email: string, password: string): Promise<{ user: User | null; error?: string }> {
    const supabase = this.getClient();
    if (!supabase) return { user: null, error: 'Cloud service not configured. Please enter your Supabase URL & Key.' };

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) return { user: null, error: error.message };
      return { user: data.user };
    } catch (err: any) {
      return { user: null, error: err.message || 'Signup failed' };
    }
  }

  static async signIn(email: string, password: string): Promise<{ user: User | null; error?: string }> {
    const supabase = this.getClient();
    if (!supabase) return { user: null, error: 'Cloud service not configured. Please enter your Supabase URL & Key.' };

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) return { user: null, error: error.message };
      return { user: data.user };
    } catch (err: any) {
      return { user: null, error: err.message || 'SignIn failed' };
    }
  }

  static async signOut(): Promise<{ error?: string }> {
    const supabase = this.getClient();
    if (!supabase) return {};

    try {
      const { error } = await supabase.auth.signOut();
      if (error) return { error: error.message };
      return {};
    } catch (err: any) {
      return { error: err.message };
    }
  }

  static async getCurrentUser(): Promise<User | null> {
    const supabase = this.getClient();
    if (!supabase) return null;

    try {
      const { data } = await supabase.auth.getUser();
      return data.user;
    } catch {
      return null;
    }
  }

  static onAuthStateChange(callback: (user: User | null) => void): () => void {
    const supabase = this.getClient();
    if (!supabase) return () => {};

    const { data: authListener } = supabase.auth.onAuthStateChange((_, session) => {
      callback(session?.user || null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }

  // ==========================================
  // CONVERSATION & MESSAGE SYNCHRONIZATION
  // ==========================================

  /**
   * Saves a conversation session and all its messages to PostgreSQL
   */
  static async syncConversation(session: ConversationSession, projectId?: string): Promise<{ success: boolean; error?: string }> {
    const supabase = this.getClient();
    if (!supabase) return { success: false, error: 'Cloud client not configured' };

    const user = await this.getCurrentUser();
    if (!user) return { success: false, error: 'User not signed in' };

    try {
      // 1. Upsert conversation record
      const { error: convError } = await supabase.from('conversations').upsert({
        id: session.id.startsWith('session-') ? undefined : session.id,
        user_id: user.id,
        panel_type: session.panelType,
        title: session.title,
        model_used: session.modelUsed,
        provider_used: session.providerUsed,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });

      if (convError) {
        console.warn('Sync conversation error:', convError);
      }

      // 2. Insert messages
      if (session.messages.length > 0) {
        const payload = session.messages.map((m) => ({
          conversation_id: session.id,
          user_id: user.id,
          sender: m.sender,
          content: m.content,
          model_used: m.modelUsed,
          provider_used: m.providerUsed,
          tool_calls: m.toolCalls || [],
          recommendation_payload: m.recommendationPayload,
          created_at: new Date(m.timestamp).toISOString(),
        }));

        await supabase.from('messages').upsert(payload, { onConflict: 'id' });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Loads saved conversations from PostgreSQL
   */
  static async loadCloudConversations(panelType: 'coding_agent' | 'research_assistant'): Promise<{
    sessions: ConversationSession[];
    error?: string;
  }> {
    const supabase = this.getClient();
    if (!supabase) return { sessions: [] };

    const user = await this.getCurrentUser();
    if (!user) return { sessions: [] };

    try {
      const { data: convs, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .eq('panel_type', panelType)
        .order('updated_at', { ascending: false });

      if (convError || !convs) return { sessions: [], error: convError?.message };

      const sessions: ConversationSession[] = [];

      for (const conv of convs) {
        const { data: msgs } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: true });

        const mappedMessages: ChatMessage[] = (msgs || []).map((m: any) => ({
          id: m.id,
          sender: m.sender,
          content: m.content,
          timestamp: new Date(m.created_at).getTime(),
          modelUsed: m.model_used,
          providerUsed: m.provider_used,
          toolCalls: m.tool_calls,
          recommendationPayload: m.recommendation_payload,
        }));

        sessions.push({
          id: conv.id,
          title: conv.title,
          panelType: conv.panel_type,
          createdAt: new Date(conv.created_at).getTime(),
          updatedAt: new Date(conv.updated_at).getTime(),
          messages: mappedMessages,
          modelUsed: conv.model_used,
          providerUsed: conv.provider_used,
        });
      }

      return { sessions };
    } catch (err: any) {
      return { sessions: [], error: err.message };
    }
  }

  /**
   * Saves a snapshot of the Shared Project Context
   */
  static async syncSharedContext(context: SharedProjectContext): Promise<{ success: boolean; error?: string }> {
    const supabase = this.getClient();
    if (!supabase) return { success: false };

    const user = await this.getCurrentUser();
    if (!user) return { success: false };

    try {
      await supabase.from('shared_context_snapshots').insert({
        user_id: user.id,
        project_name: context.projectName,
        context_data: context,
        updated_at: new Date().toISOString(),
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}
