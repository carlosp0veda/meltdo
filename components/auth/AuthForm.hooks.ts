import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { ApiError } from "@/lib/api";
import type { CreateUserInput, DemoLoginDto, LoginInput, UserDto } from "@/lib/schemas";
import { authKeys, createUser, demoLogin, fetchDemoLogin, fetchMe, login, logout } from "./AuthForm.data";

export function useMe() {
  return useQuery<UserDto, ApiError>({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

function onSignedIn(queryClient: QueryClient, user: UserDto) {
  // Another account was cached on this device: drop its data and queued changes.
  const previous = queryClient.getQueryData<UserDto>(authKeys.me);
  if (previous && previous.id !== user.id) queryClient.clear();

  queryClient.setQueryData(authKeys.me, user);
  void queryClient.resumePausedMutations();
}

export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation<UserDto, ApiError, LoginInput>({
    mutationFn: login,
    // Fail right away when offline instead of waiting for a connection.
    networkMode: "always",
    onSuccess: (user) => {
      onSignedIn(queryClient, user);
      router.replace("/");
    },
  });
}

/** The demo account's email when the server offers the demo login; an error (404) when it doesn't. */
export function useDemoAvailability() {
  return useQuery<DemoLoginDto, ApiError>({
    queryKey: authKeys.demo,
    queryFn: fetchDemoLogin,
    retry: false,
    staleTime: Infinity,
  });
}

export function useDemoLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation<UserDto, ApiError, void>({
    mutationFn: demoLogin,
    networkMode: "always",
    onSuccess: (user) => {
      onSignedIn(queryClient, user);
      router.replace("/");
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation<UserDto, ApiError, CreateUserInput>({
    mutationFn: createUser,
    networkMode: "always",
    onSuccess: (user) => {
      onSignedIn(queryClient, user);
      router.replace("/");
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation<void, ApiError>({
    mutationFn: logout,
    networkMode: "always",
    onSuccess: () => {
      // Also removes the persisted copy, so the next person on this device sees nothing.
      queryClient.clear();
      router.replace("/login");
    },
  });
}
