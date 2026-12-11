import { useMutation, useQueryClient } from '@tanstack/react-query';
import { login, logout } from './auth.api';
import { authKeys } from './auth.keys';
import type { LoginInput } from './auth.types';

export const useLogin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.all }),
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    // Drop every cached query: nothing fetched with the old token may stay on screen.
    onSettled: () => queryClient.clear(),
  });
};
