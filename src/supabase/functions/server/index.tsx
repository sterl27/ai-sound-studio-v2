import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';

const app = new Hono();

// Enable CORS for all routes
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

// Add logging
app.use('*', logger(console.log));

// Initialize Supabase client for server operations
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Initialize database tables
app.get('/make-server-fae6a9bb/init', async (c) => {
  try {
    // Create chat_messages table if it doesn't exist
    const { error: tableError } = await supabase.rpc('create_chat_messages_table');
    
    if (tableError && !tableError.message.includes('already exists')) {
      console.error('Error creating table:', tableError);
      return c.json({ error: 'Failed to initialize database' }, 500);
    }

    return c.json({ message: 'Database initialized successfully' });
  } catch (error) {
    console.error('Initialization error:', error);
    return c.json({ error: 'Failed to initialize database' }, 500);
  }
});

// Health check endpoint
app.get('/make-server-fae6a9bb/health', (c) => {
  return c.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// User registration endpoint
app.post('/make-server-fae6a9bb/auth/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    if (password.length < 6) {
      return c.json({ error: 'Password must be at least 6 characters' }, 400);
    }

    // Create user with Supabase Auth Admin API
    const { data, error } = await supabase.auth.admin.createUser({
      email: email,
      password: password,
      user_metadata: { 
        name: name || '',
        full_name: name || ''
      },
      // Automatically confirm the user's email since email server may not be configured
      email_confirm: true
    });

    if (error) {
      console.error('User creation error:', error);
      if (error.message.includes('already registered')) {
        return c.json({ error: 'This email is already registered' }, 400);
      }
      return c.json({ error: error.message }, 500);
    }

    console.log('User created successfully:', data.user?.email);
    return c.json({ 
      user: data.user,
      message: 'Account created successfully. You can now sign in.'
    });
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({ error: 'Failed to create account' }, 500);
  }
});

// Chat message endpoints
app.post('/make-server-fae6a9bb/chat/send', async (c) => {
  try {
    const { content, session_name, sender_id, sender_email } = await c.req.json();
    
    if (!content || !session_name || !sender_id) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        content,
        session_name,
        sender_id,
        sender_email
      })
      .select()
      .single();

    if (error) {
      console.error('Error inserting message:', error);
      return c.json({ error: 'Failed to send message' }, 500);
    }

    return c.json({ message: data });
  } catch (error) {
    console.error('Send message error:', error);
    return c.json({ error: 'Failed to send message' }, 500);
  }
});

app.get('/make-server-fae6a9bb/chat/:sessionName', async (c) => {
  try {
    const sessionName = c.req.param('sessionName');
    
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_name', sessionName)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching messages:', error);
      return c.json({ error: 'Failed to fetch messages' }, 500);
    }

    return c.json({ messages: data });
  } catch (error) {
    console.error('Fetch messages error:', error);
    return c.json({ error: 'Failed to fetch messages' }, 500);
  }
});

// Session management endpoints
app.post('/make-server-fae6a9bb/sessions/save', async (c) => {
  try {
    const { session_name, session_data, user_id } = await c.req.json();
    
    if (!session_name || !session_data) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    const { data, error } = await supabase
      .from('audio_sessions')
      .upsert({
        name: session_name,
        data: session_data,
        owner_id: user_id,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving session:', error);
      return c.json({ error: 'Failed to save session' }, 500);
    }

    return c.json({ session: data });
  } catch (error) {
    console.error('Save session error:', error);
    return c.json({ error: 'Failed to save session' }, 500);
  }
});

app.get('/make-server-fae6a9bb/sessions/:sessionName', async (c) => {
  try {
    const sessionName = c.req.param('sessionName');
    
    const { data, error } = await supabase
      .from('audio_sessions')
      .select('*')
      .eq('name', sessionName)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return c.json({ error: 'Session not found' }, 404);
      }
      console.error('Error fetching session:', error);
      return c.json({ error: 'Failed to fetch session' }, 500);
    }

    return c.json({ session: data });
  } catch (error) {
    console.error('Fetch session error:', error);
    return c.json({ error: 'Failed to fetch session' }, 500);
  }
});

// Error handling middleware
app.onError((err, c) => {
  console.error('Server error:', err);
  return c.json({ error: 'Internal server error' }, 500);
});

// 404 handler
app.notFound((c) => {
  return c.json({ error: 'Not found' }, 404);
});

Deno.serve(app.fetch);