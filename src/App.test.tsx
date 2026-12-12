import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { Home } from './pages/Home';
import { WaitlistProvider } from './context/WaitlistContext';
import { WaitlistModal } from './components/WaitlistModal';

const renderHomeWithWaitlist = () =>
  render(
    <WaitlistProvider>
      <Home />
      <WaitlistModal />
    </WaitlistProvider>,
  );

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

test('renders Lucid StoryBrand visual tutor hero, waitlist CTA, and authentic Spatial Study Desk showcase', () => {
  renderHomeWithWaitlist();

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    /A visual tutor that makes hard topics click/i,
  );
  expect(screen.getByRole('button', { name: /Get early access/i })).toBeInTheDocument();
  expect(screen.queryByText(/7-day trial for \$1/i)).not.toBeInTheDocument();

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

test('completes the progressive two-step Customer Discovery waitlist flow from the hero', async () => {
  renderHomeWithWaitlist();

  // Invalid email shows accessible error alert
  const heroSubmit = screen.getByRole('button', { name: /Get early access/i });
  fireEvent.click(heroSubmit);
  expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);

  // Valid email submits Step 1 and opens Step 2 Earlyvangelist discovery modal
  const heroInput = screen.getAllByPlaceholderText(/Enter your email address/i)[0];
  fireEvent.change(heroInput, { target: { value: 'student@stanford.edu' } });
  fireEvent.click(heroSubmit);

  const dialog = await screen.findByRole('dialog');
  const modal = within(dialog);
  expect(modal.getByText(/You’re on the early access list\./i)).toBeInTheDocument();

  // Complete Step 2 Earlyvangelist discovery questions
  fireEvent.click(modal.getByRole('button', { name: /Med \/ Grad \/ Law/i }));
  fireEvent.click(modal.getByRole('button', { name: /Biology \/ Med/i }));
  fireEvent.click(modal.getByRole('button', { name: /ChatGPT \/ AI chat/i }));
  fireEvent.click(modal.getByRole('checkbox'));
  fireEvent.click(modal.getByRole('button', { name: /Save & prioritize my spot/i }));

  // Step 3 Founding confirmation reflects subject + founder chat note
  await waitFor(() => {
    expect(modal.getByText(/Spot saved — and prioritized\./i)).toBeInTheDocument();
  });
  expect(modal.getByText(/Biology \/ Med/i)).toBeInTheDocument();
  expect(modal.getByText(/Thanks for being open to a quick founder chat!/i)).toBeInTheDocument();
});

test('live demo CTA opens subject-aware waitlist modal pre-tagged with active subject', async () => {
  renderHomeWithWaitlist();

  fireEvent.click(screen.getByRole('tab', { name: /Biology/i }));
  fireEvent.click(screen.getByRole('button', { name: /Request access for your topic/i }));

  const dialog = await screen.findByRole('dialog');
  const modal = within(dialog);
  expect(modal.getByText(/Use Lucid with your own biology \/ med notes\./i)).toBeInTheDocument();

  fireEvent.change(modal.getByLabelText(/Email address/i), {
    target: { value: 'premed@example.edu' },
  });
  fireEvent.click(modal.getByRole('button', { name: /Get early access/i }));

  await waitFor(() => {
    expect(modal.getByText(/1\. What best describes you right now\?/i)).toBeInTheDocument();
  });
  // Biology / Med chip is already pre-selected from the live demo context!
  expect(modal.getByRole('button', { name: /Biology \/ Med/i })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
