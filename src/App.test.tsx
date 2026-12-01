import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Home } from './pages/Home';

test('renders Lucid StoryBrand visual tutor hero and interactive demo', () => {
  render(<Home />);

  // StoryBrand 5-second Grunt Test hero
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    /Stop rereading/i,
  );
  expect(screen.getAllByText(/Start Learning Free/i).length).toBeGreaterThan(0);

  // Interactive Reverse Review toggle inside VisualTutorShowcase
  const reverseReviewBtn = screen.getByRole('button', { name: /Reverse Review/i });
  fireEvent.click(reverseReviewBtn);
  expect(screen.getByText(/Reverse Review Active:/i)).toBeInTheDocument();

  // Switch to Live Voice mode
  const liveModeBtn = screen.getByRole('tab', { name: /Live Voice/i });
  fireEvent.click(liveModeBtn);
  expect(screen.getByText(/Lucid Live Voice Tutor/i)).toBeInTheDocument();
});
