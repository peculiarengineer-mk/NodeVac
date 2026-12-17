import { ThemeProvider } from './contexts/ThemeContext';
import { OneClickApp } from './features/oneclick/OneClickApp';

function App() {
  return (
    <ThemeProvider>
      <OneClickApp />
    </ThemeProvider>
  );
}

export default App;
