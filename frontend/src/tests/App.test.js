import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import App from '../App';
import authSlice from '../store/slices/authSlice';
import featureFlagSlice from '../store/slices/featureFlagSlice';

// Mock store for testing
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: authSlice,
      featureFlags: featureFlagSlice,
    },
    preloadedState: {
      auth: {
        isAuthenticated: false,
        user: null,
        token: null,
        loading: false,
        error: null,
        ...initialState.auth,
      },
      featureFlags: {
        flags: [],
        loading: false,
        error: null,
        ...initialState.featureFlags,
      },
    },
  });
};

const renderWithProviders = (ui, { initialState = {}, ...renderOptions } = {}) => {
  const store = createMockStore(initialState);
  
  function Wrapper({ children }) {
    return (
      <Provider store={store}>
        <BrowserRouter>
          {children}
        </BrowserRouter>
      </Provider>
    );
  }
  
  return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
};

describe('App Component', () => {
  test('renders without crashing', () => {
    renderWithProviders(<App />);
  });

  test('shows login form when not authenticated', () => {
    renderWithProviders(<App />);
    expect(screen.getByText(/sign in/i)).toBeInTheDocument();
  });

  test('shows dashboard when authenticated', () => {
    renderWithProviders(<App />, {
      initialState: {
        auth: {
          isAuthenticated: true,
          user: { id: '1', name: 'Test User', email: 'test@example.com' },
          token: 'fake-token',
        },
      },
    });
    
    // Should show dashboard content
    expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
  });
});