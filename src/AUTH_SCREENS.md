# Authentication Screens Documentation

## Overview

The AI Sound Studio now includes professional login and registration screens with a sleek DAW-inspired aesthetic.

## Components

### 1. LoginScreen (`/components/LoginScreen.tsx`)
A full-screen login interface with:
- Email and password input fields
- Client-side validation
- Real-time error messaging
- Password-based authentication
- Options to switch to registration or continue as guest
- Supabase availability detection

**Features:**
- ✅ Professional dark theme matching DAW aesthetic
- ✅ Purple accent colors for brand consistency
- ✅ Icon-enhanced input fields (Mail, Lock icons)
- ✅ Loading states with spinner animations
- ✅ Comprehensive error handling
- ✅ Keyboard support (Enter to submit)
- ✅ Graceful degradation when Supabase is unavailable

### 2. RegistrationScreen (`/components/RegistrationScreen.tsx`)
A full-screen registration interface with:
- Full name input field
- Email and password input fields
- Password confirmation
- Real-time password strength indicator
- Client-side validation
- Success confirmation with auto-redirect

**Features:**
- ✅ Password strength meter (4 levels: Too short, Weak, Good, Strong)
- ✅ Visual feedback for password matching
- ✅ All features from LoginScreen
- ✅ Success message before redirect to login

**Password Strength Criteria:**
- **Too Short**: Less than 6 characters (Red)
- **Weak**: 6+ characters (Orange)
- **Good**: 8+ characters with mix of letters/numbers (Yellow)
- **Strong**: 8+ characters with uppercase, lowercase, numbers, and special characters (Green)

### 3. AuthScreen (`/components/AuthScreen.tsx`)
A wrapper component that manages the authentication flow:
- Shows LoginScreen by default
- Switches to RegistrationScreen when user clicks "Create New Account"
- Handles the skip authentication flow
- Automatically hides when user is authenticated

## Authentication Flow

### New User Registration
1. User clicks "Create New Account" on login screen
2. RegistrationScreen is displayed
3. User enters name, email, password, and confirms password
4. Client-side validation checks all fields
5. Password strength is evaluated and displayed
6. On submit, `signUp()` is called from `useSupabaseAuth`
7. User account is created in Supabase
8. Success message is shown
9. User is redirected to login screen after 2 seconds
10. User can now sign in with their credentials

### Existing User Login
1. LoginScreen is displayed by default
2. User enters email and password
3. Client-side validation checks fields
4. On submit, `signInWithPassword()` is called from `useSupabaseAuth`
5. Supabase authenticates the user
6. On success, user is logged in and redirected to main app
7. On error, user-friendly error message is displayed

### Guest Mode
1. User clicks "Continue as Guest" on any auth screen
2. Auth screens are dismissed
3. App is accessible with limited features
4. No collaboration or cloud save features
5. Local storage still works for sessions

## Updated Hook: useSupabaseAuth

### New Methods

#### `signInWithPassword(email: string, password: string): Promise<any>`
Authenticates user with email and password.

**Parameters:**
- `email`: User's email address
- `password`: User's password

**Returns:** Promise resolving to auth data

**Throws:**
- "Authentication service is not available" if Supabase is down
- "Invalid email or password" for incorrect credentials
- "Cannot connect to authentication service" for network errors

#### `signUp(email: string, password: string, name: string): Promise<any>`
Creates a new user account.

**Parameters:**
- `email`: User's email address
- `password`: User's password (min 6 characters)
- `name`: User's full name

**Returns:** Promise resolving to auth data

**Throws:**
- "This email is already registered" if email exists
- "Password must be at least 6 characters" for short passwords
- "Name is required" if name is missing

## Integration with App.tsx

### State Management
```typescript
const [showAuthScreen, setShowAuthScreen] = useState(true);
const [authSkipped, setAuthSkipped] = useState(false);
```

### Conditional Rendering
The app now shows AuthScreen first if:
- User is not authenticated
- User hasn't skipped authentication
- `showAuthScreen` is true

Once authenticated or skipped, the main DAW interface is displayed.

### User Info Display
When logged in, a small card in the top-right shows:
- User's email
- Sign Out button

## Server-Side Registration Endpoint

### `/make-server-fae6a9bb/auth/signup` (POST)

A server endpoint for user registration using Supabase Admin API.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe"
}
```

**Response (Success):**
```json
{
  "user": { ... },
  "message": "Account created successfully. You can now sign in."
}
```

**Response (Error):**
```json
{
  "error": "This email is already registered"
}
```

**Features:**
- ✅ Auto-confirms email (email_confirm: true) for development
- ✅ Stores user metadata (name, full_name)
- ✅ Validates password length (min 6 characters)
- ✅ Handles duplicate email errors gracefully

## Styling

### Theme
- **Background**: Gradient from gray-900 via purple-900/20 to gray-900
- **Cards**: Semi-transparent gray-800 with backdrop blur
- **Primary Color**: Purple-600 for buttons and accents
- **Text**: White for headings, gray-300 for labels, gray-400 for descriptions
- **Borders**: Gray-700 for cards, gray-600 for inputs

### Responsive Design
- Centered card layout
- Max width: 448px (md)
- Full viewport height
- Padding: 1rem on mobile
- Works on all screen sizes

## Error Handling

### User-Friendly Messages
All technical errors are converted to user-friendly messages:

**Network Errors:**
- "Cannot connect to authentication service. Please try again later."

**Validation Errors:**
- "Please enter your email address"
- "Please enter a valid email address"
- "Password must be at least 6 characters"
- "Passwords do not match"

**Authentication Errors:**
- "Invalid email or password. Please check your credentials and try again."
- "This email is already registered. Please sign in instead."
- "Authentication service is currently unavailable."

## Accessibility

### Form Features
- ✅ Proper label associations
- ✅ Semantic HTML
- ✅ Keyboard navigation (Tab, Enter)
- ✅ ARIA labels where needed
- ✅ Clear focus indicators
- ✅ Error announcements
- ✅ Loading state indicators
- ✅ Disabled states for buttons during loading

### Visual Feedback
- ✅ Icon indicators for input types
- ✅ Color-coded error/success messages
- ✅ Loading spinners during async operations
- ✅ Password strength visualization
- ✅ Hover states for interactive elements

## Security Considerations

### Client-Side
- ✅ Password minimum length validation (6 characters)
- ✅ Email format validation
- ✅ XSS prevention through React
- ✅ No password display in logs

### Server-Side
- ✅ Supabase Auth handles password hashing
- ✅ Service role key used only on server
- ✅ CORS configured properly
- ✅ Input validation on server

### Best Practices
- ⚠️ For production, enable email confirmation
- ⚠️ Configure SMTP for password reset emails
- ⚠️ Add rate limiting for login attempts
- ⚠️ Enable ReCAPTCHA for bot prevention
- ⚠️ Set up proper session management

## Future Enhancements

Potential improvements for production:
- [ ] Forgot password flow
- [ ] Email verification requirement
- [ ] Social login (Google, GitHub, etc.)
- [ ] Two-factor authentication (2FA)
- [ ] Remember me functionality
- [ ] Password reset functionality
- [ ] Account settings page
- [ ] Profile picture upload
- [ ] Username support
- [ ] OAuth provider integration

## Testing

### Manual Testing Checklist
- [ ] Registration with valid credentials
- [ ] Registration with existing email
- [ ] Registration with weak password
- [ ] Login with valid credentials
- [ ] Login with invalid credentials
- [ ] Password strength indicator updates
- [ ] Password mismatch detection
- [ ] Skip authentication works
- [ ] Sign out works
- [ ] Supabase unavailable message shows
- [ ] Form validation triggers correctly
- [ ] Keyboard navigation works
- [ ] Error messages are clear
- [ ] Success messages display
- [ ] Loading states appear

## Troubleshooting

### "Authentication service is currently unavailable"
- Check Supabase connection status in browser console
- Verify Supabase project is active
- Check network connectivity
- Review CORS settings

### "This email is already registered"
- User should use login screen instead
- Or use password reset (when implemented)

### "Invalid email or password"
- Verify credentials are correct
- Check Caps Lock is off
- Ensure email is confirmed (if email confirmation is enabled)

## Support

For issues or questions:
1. Check browser console for detailed error logs
2. Review AuthDebug component (bottom-right corner in dev mode)
3. Verify Supabase project configuration
4. Check connection test output in console
