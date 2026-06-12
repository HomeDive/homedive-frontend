import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ConstituencySaveButton from '@/components/ui/ConstituencySaveButton';

const {
  mockFetch,
  mockSaveItem,
  mockUnsaveItem,
  mockRefreshSavedItems,
  mockIsSaved,
  mockShowToast,
  mockShowErrorToast,
  mockOpenLogin,
} = vi.hoisted(() => ({
  mockFetch: vi.fn(),
  mockSaveItem: vi.fn(),
  mockUnsaveItem: vi.fn(),
  mockRefreshSavedItems: vi.fn(),
  mockIsSaved: vi.fn(),
  mockShowToast: vi.fn(),
  mockShowErrorToast: vi.fn(),
  mockOpenLogin: vi.fn(),
}));

vi.mock('@/contexts/SavedItemsContext', () => ({
  getSavedItemId: ({
    constituencyName,
    constituency_code,
  }: {
    constituencyName: string;
    constituency_code: string;
  }) => constituency_code || constituencyName,
  useSavedItems: () => ({
    saveItem: mockSaveItem,
    unsaveItem: mockUnsaveItem,
    isSaved: mockIsSaved,
    refreshSavedItems: mockRefreshSavedItems,
  }),
}));

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({
    showToast: mockShowToast,
    showErrorToast: mockShowErrorToast,
  }),
}));

vi.mock('@/contexts/LoginModalContext', () => ({
  useLoginModal: () => ({
    openLogin: mockOpenLogin,
  }),
}));

const result = {
  constituencyName: 'Test and Place',
  constituency_code: 'E14001334',
  displayName: 'Test & Place',
};

describe('ConstituencySaveButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsSaved.mockReturnValue(false);
    mockRefreshSavedItems.mockResolvedValue(undefined);
    mockFetch.mockResolvedValue({ status: 204 });
    vi.stubGlobal('fetch', mockFetch);
  });

  it('saves an unsaved constituency and shows the save toast', async () => {
    render(<ConstituencySaveButton result={result} />);

    expect(mockIsSaved).toHaveBeenCalledWith(result.constituency_code);

    fireEvent.click(screen.getByRole('button', { name: 'Save constituency' }));

    expect(mockSaveItem).toHaveBeenCalledWith(result);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/user/likes/E14001334',
        {
          method: 'PUT',
          headers: expect.any(Headers),
          credentials: 'include',
        },
      );
    });

    await waitFor(() => {
      expect(mockRefreshSavedItems).toHaveBeenCalled();
      expect(mockShowToast).toHaveBeenCalledWith('save', result);
    });
  });

  it('unsaves a saved constituency and queues an undo toast', async () => {
    mockIsSaved.mockReturnValue(true);

    render(<ConstituencySaveButton result={result} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove constituency from saved areas',
      }),
    );

    expect(mockUnsaveItem).toHaveBeenCalledWith(result.constituency_code);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/user/likes/E14001334',
        {
          method: 'DELETE',
          headers: expect.any(Headers),
          credentials: 'include',
        },
      );
    });

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith(
        'unsave',
        result,
        expect.any(Function),
      );
    });
  });

  it('uses the custom login handler when saving requires authentication', async () => {
    const onRequireLogin = vi.fn();
    mockFetch.mockResolvedValue({ status: 401 });

    render(
      <ConstituencySaveButton
        result={result}
        onRequireLogin={onRequireLogin}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save constituency' }));

    expect(mockSaveItem).toHaveBeenCalledWith(result);

    await waitFor(() => {
      expect(mockUnsaveItem).toHaveBeenCalledWith(result.constituency_code);
      expect(onRequireLogin).toHaveBeenCalledTimes(1);
    });

    expect(mockOpenLogin).not.toHaveBeenCalled();
  });
});
