import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Home } from './pages/Home';

test('renders Lucid StoryBrand visual tutor hero and authentic Spatial Study Desk showcase', () => {
  render(<Home />);

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    /A visual tutor that makes hard topics click/i,
  );
  expect(screen.getAllByText(/Get started/i).length).toBeGreaterThan(0);
  expect(screen.queryByText(/Start learning free/i)).not.toBeInTheDocument();

  // Open Scene 1: Whole-Map-First Spatial Mind Map + PDF Bridge
  fireEvent.click(screen.getByRole('tab', { name: /1 · Whole Map/i }));
  expect(screen.getByText(/^Whole Map First$/i)).toBeInTheDocument();
  expect(screen.getByText(/In plain English/i)).toBeInTheDocument();

  // Click a Map branch -> opens collapsible Tutor Thread Drawer
  fireEvent.click(screen.getByRole('button', { name: /Turning Point/i }));
  expect(screen.getByLabelText(/Lucid Tutor Thread/i)).toBeInTheDocument();

  // Open Python-verified practice challenge inside the Tutor Thread Drawer
  fireEvent.click(screen.getByRole('button', { name: /Practice problem/i }));
  expect(screen.getByText(/Python-verified/i)).toBeInTheDocument();

  // Switch live lesson subjects: Biology (Voltage + Membrane Ion Channels)
  fireEvent.click(screen.getByRole('tab', { name: /Biology/i }));
  expect(screen.getByText(/How does a neuron fire a signal/i)).toBeInTheDocument();
  expect(screen.getByText(/Na⁺ Gate/i)).toBeInTheDocument();
  expect(screen.getByText(/K⁺ Gate/i)).toBeInTheDocument();

  // Switch to Computer Science (Synchronized Python Code + Call Stack Trace)
  fireEvent.click(screen.getByRole('tab', { name: /Computer Science/i }));
  expect(screen.getByText(/How does recursion actually unwind/i)).toBeInTheDocument();
  expect(screen.getByText(/factorial\.py/i)).toBeInTheDocument();

  // Jump to Scene 3 Active Recall Check and answer
  fireEvent.click(screen.getByRole('tab', { name: /3 · Recall Check/i }));
  expect(screen.getByText(/Active Recall Check/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Infinite frames push until Stack Overflow/i }));
  expect(screen.getByText(/Spaced review scheduled in 3 days/i)).toBeInTheDocument();

  // Launch 60s Reverse Review directly from Scene 3 feedback & lock in spaced review
  fireEvent.click(screen.getByRole('button', { name: /Run 60s Reverse Review/i }));
  expect(screen.getByText(/Key answers are blurred/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Got it!/i }));
  expect(screen.getByText(/1d → 3d/i)).toBeInTheDocument();

  // Switch to Live Voice Q&A on the exact same shared stage
  fireEvent.click(screen.getByRole('tab', { name: /Ask Live/i }));
  expect(screen.getByText(/Lucid Live Voice/i)).toBeInTheDocument();
});
