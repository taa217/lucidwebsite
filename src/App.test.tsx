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

test('renders clear StoryBrand hero, unified CTAs, Guide authority, and zero jargon', () => {
  renderHomeWithWaitlist();

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    /Understand your hardest classes in half the time\./i,
  );
  // Unified Direct CTA appears across hero, plan, success, and closing card
  expect(screen.getAllByRole('button', { name: /Get Free Early Access/i }).length).toBeGreaterThanOrEqual(4);
  // Visible Transitional CTA
  expect(screen.getByRole('link', { name: /Try a 60-Second Lesson/i })).toBeInTheDocument();
  // Guide Authority cards grounded in memory science
  expect(screen.getByText(/65% vs\. 10%/i)).toBeInTheDocument();
  expect(screen.getByText(/82% lost/i)).toBeInTheDocument();
  // Old insider jargon removed from homepage
  expect(screen.queryByText(/Reverse Review/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Own Link/i)).not.toBeInTheDocument();
});

test('completes the continuous animated visual lesson and backwards memory test', async () => {
  renderHomeWithWaitlist();

  // Start the continuous visual video from 0:00 (Act 1 Intro)
  fireEvent.click(screen.getByRole('button', { name: /Play Visual Lesson/i }));
  expect(await screen.findByRole('slider', { name: /Video timeline/i })).toBeInTheDocument();
  expect(screen.getByText(/Visual Memory Intro/i)).toBeInTheDocument();

  // Jump across all 5 video chapters (#1 -> #5) via chapter tabs
  fireEvent.click(screen.getByRole('tab', { name: /#1 Front Grille/i }));
  expect(await screen.findByRole('heading', { name: /Fire Hydrant/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /#2 Car Hood/i }));
  expect(screen.getByRole('heading', { name: /Floating Balloons/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /#3 Windshield/i }));
  expect(screen.getByRole('heading', { name: /Glowing Light Bulb/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /#4 Dashboard/i }));
  expect(screen.getByRole('heading', { name: /Squished Berries/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /#5 Rear Trunk/i }));
  expect(screen.getByRole('heading', { name: /Wild Boar/i })).toBeInTheDocument();

  // Begin Backwards Memory Test (#5 -> #1)
  fireEvent.click(screen.getByRole('button', { name: /Test My Memory Backwards/i }));

  const backwardsAnswers = ['Boron', 'Beryllium', 'Lithium', 'Helium', 'Hydrogen'];
  for (let idx = 0; idx < backwardsAnswers.length; idx += 1) {
    const answer = backwardsAnswers[idx];
    const btn = await screen.findByRole('button', { name: new RegExp(`^${answer}$`, 'i') });
    fireEvent.click(btn);
    expect(screen.getByText(/Locked in!/i)).toBeInTheDocument();
    if (idx < backwardsAnswers.length - 1) {
      fireEvent.click(screen.getByRole('button', { name: /Next Backwards:/i }));
    } else {
      fireEvent.click(screen.getByRole('button', { name: /See My Score/i }));
    }
  }

  // Verify victory payoff and CTA
  expect(await screen.findByText(/5 \/ 5 recalled backwards/i)).toBeInTheDocument();
  expect(
    screen.getByText(/You just learned 5 chemistry elements backwards in under a minute\./i),
  ).toBeInTheDocument();
});

test('completes the two-step waitlist flow and unlocks the 5-Minute Visual Memory Cheat Sheet', async () => {
  renderHomeWithWaitlist();

  // Invalid email shows accessible alert
  const heroSubmit = document.getElementById('hero-early-access-cta') as HTMLButtonElement;
  fireEvent.click(heroSubmit);
  expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);

  // Valid email submits Step 1 and opens Step 2 discovery modal
  const heroInput = screen.getAllByPlaceholderText(/Enter your email address/i)[0];
  fireEvent.change(heroInput, { target: { value: 'student@stanford.edu' } });
  fireEvent.click(heroSubmit);

  const dialog = await screen.findByRole('dialog');
  const modal = within(dialog);
  expect(modal.getByText(/You’re on the early access list\./i)).toBeInTheDocument();

  // Complete Step 2 discovery questions
  fireEvent.click(modal.getByRole('button', { name: /Med \/ Grad \/ Law/i }));
  fireEvent.click(modal.getByRole('button', { name: /Biology \/ Med/i }));
  fireEvent.click(modal.getByRole('button', { name: /ChatGPT \/ AI chat/i }));
  fireEvent.click(modal.getByRole('checkbox'));
  fireEvent.click(modal.getByRole('button', { name: /Save & prioritize my spot/i }));

  // Step 3 confirmation unlocks the Visual Memory Cheat Sheet + shows founder chat confirmation
  await waitFor(() => {
    expect(modal.getByText(/Spot saved — and prioritized\./i)).toBeInTheDocument();
  });
  expect(modal.getByText(/Your free guide is unlocked/i)).toBeInTheDocument();
  expect(modal.getByRole('link', { name: /Open Guide/i })).toHaveAttribute(
    'href',
    expect.stringContaining('/lucid-visual-memory-guide.html'),
  );
  expect(modal.getByText(/Thanks for being open to a quick founder chat!/i)).toBeInTheDocument();
});
