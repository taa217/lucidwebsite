import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Home } from './pages/Home';

test('renders Lucid StoryBrand visual tutor hero and interactive playground', () => {
  render(<Home />);

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    /A visual tutor that makes hard topics click/i,
  );
  expect(screen.getAllByText(/Get started/i).length).toBeGreaterThan(0);
  expect(screen.queryByText(/Start learning free/i)).not.toBeInTheDocument();

  // Switch live lesson subjects
  fireEvent.click(screen.getByRole('tab', { name: /Biology/i }));
  expect(screen.getByText(/How does a neuron fire a signal/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /Computer Science/i }));
  expect(screen.getByText(/How does recursion actually unwind/i)).toBeInTheDocument();

  // Toggle Reverse Review inside the live playground
  fireEvent.click(screen.getByRole('button', { name: /Reverse Review/i }));
  expect(screen.getByText(/Key answers are blurred/i)).toBeInTheDocument();

  // Switch to Live Voice Q&A
  fireEvent.click(screen.getByRole('tab', { name: /Ask Live/i }));
  expect(screen.getByText(/Lucid Live Voice/i)).toBeInTheDocument();
});
