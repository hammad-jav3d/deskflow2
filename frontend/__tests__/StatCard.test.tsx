import { render, screen } from '@testing-library/react';
import { StatCard } from '@/components/StatCard';

describe('StatCard', () => {
  it('displays the statistic label, numeric count, and optional hint', () => {
    render(
      <StatCard
        label="In Progress"
        value={14}
        accent="amber"
        hint="Actively investigated by agents"
      />
    );

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(
      screen.getByText('Actively investigated by agents')
    ).toBeInTheDocument();
  });
});
