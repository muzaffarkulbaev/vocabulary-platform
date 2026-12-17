import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminApi,
  catalogApi,
  gamesApi,
  languageApi,
  reviewsApi,
  statisticsApi,
  trainingApi,
  vocabularyApi,
  workspaceApi,
  type WordPayload,
  type WordQuery
} from './endpoints';
import { keys } from './queryKeys';
import type { GameType, ReviewRating } from '../types';

export const useLanguages = () =>
  useQuery({ queryKey: keys.languages, queryFn: languageApi.list, staleTime: 10 * 60_000 });

export const useWorkspaces = () =>
  useQuery({ queryKey: keys.workspaces, queryFn: workspaceApi.list });

export const useWorkspace = (workspaceId: string) =>
  useQuery({
    queryKey: keys.workspace(workspaceId),
    queryFn: () => workspaceApi.get(workspaceId),
    enabled: Boolean(workspaceId)
  });

export const useCreateWorkspace = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: workspaceApi.create,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: keys.workspaces })
  });
};

export const useUpdateWorkspace = (workspaceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name?: string | null }) => workspaceApi.update(workspaceId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.workspaces });
      void queryClient.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
    }
  });
};

export const useDeleteWorkspace = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: workspaceApi.remove,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: keys.workspaces })
  });
};

export const useSetDefaultWorkspace = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: workspaceApi.setDefault,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: keys.workspaces })
  });
};

export const useTopics = (workspaceId: string) =>
  useQuery({
    queryKey: keys.topics(workspaceId),
    queryFn: () => catalogApi.topics(workspaceId),
    enabled: Boolean(workspaceId)
  });

export const useWords = (workspaceId: string, params: WordQuery) =>
  useQuery({
    queryKey: keys.words(workspaceId, params),
    queryFn: () => vocabularyApi.list(workspaceId, params),
    enabled: Boolean(workspaceId)
  });

export const useCreateWord = (workspaceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: WordPayload) => vocabularyApi.create(workspaceId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['words', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: keys.overview(workspaceId) });
      void queryClient.invalidateQueries({
        queryKey: keys.due(workspaceId, { limit: 20, offset: 0 })
      });
    }
  });
};

export const useUpdateWord = (workspaceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ wordId, body }: { wordId: string; body: Partial<WordPayload> }) =>
      vocabularyApi.update(workspaceId, wordId, body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['words', workspaceId] })
  });
};

export const useDeleteWord = (workspaceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (wordId: string) => vocabularyApi.remove(workspaceId, wordId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['words', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: keys.overview(workspaceId) });
    }
  });
};

export const useCatalogWords = (workspaceId: string, params: WordQuery) =>
  useQuery({
    queryKey: keys.catalog(workspaceId, params),
    queryFn: () => catalogApi.words(workspaceId, params),
    enabled: Boolean(workspaceId)
  });

export const useCreateTrainingSession = (workspaceId: string) =>
  useMutation({
    mutationFn: (body: {
      count: number;
      source: 'USER' | 'GLOBAL' | 'MIXED';
      topicIds: string[];
    }) => trainingApi.create(workspaceId, body)
  });

export const useTrainingSession = (workspaceId: string, sessionId: string) =>
  useQuery({
    queryKey: keys.session(workspaceId, sessionId),
    queryFn: () => trainingApi.get(workspaceId, sessionId),
    enabled: Boolean(workspaceId && sessionId)
  });

export const useCompleteTrainingSession = (workspaceId: string, sessionId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => trainingApi.complete(workspaceId, sessionId),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: keys.session(workspaceId, sessionId) })
  });
};

export const useStartGame = (workspaceId: string, sessionId: string) =>
  useMutation({
    mutationFn: ({ gameType }: { gameType: GameType }) =>
      gamesApi.start(workspaceId, sessionId, gameType)
  });

export const useGameRound = <TPayload>(workspaceId: string, roundId: string) =>
  useQuery({
    queryKey: keys.round(workspaceId, roundId),
    queryFn: () => gamesApi.get<TPayload>(workspaceId, roundId),
    enabled: Boolean(workspaceId && roundId),
    refetchOnWindowFocus: false
  });

export const useAnswerGame = (workspaceId: string, roundId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => gamesApi.answer(workspaceId, roundId, body),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: keys.round(workspaceId, roundId) })
  });
};

export const useCompleteGame = (workspaceId: string, roundId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => gamesApi.complete(workspaceId, roundId),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: keys.round(workspaceId, roundId) })
  });
};

export const useDueReviews = (workspaceId: string, params = { limit: 20, offset: 0 }) =>
  useQuery({
    queryKey: keys.due(workspaceId, params),
    queryFn: () => reviewsApi.due(workspaceId, params),
    enabled: Boolean(workspaceId)
  });

export const useRateReview = (workspaceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ wordId, rating }: { wordId: string; rating: ReviewRating }) =>
      reviewsApi.rate(workspaceId, wordId, rating),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['due-reviews', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: keys.overview(workspaceId) });
    }
  });
};

export const useOverviewStats = (workspaceId: string) =>
  useQuery({
    queryKey: keys.overview(workspaceId),
    queryFn: () => statisticsApi.overview(workspaceId),
    enabled: Boolean(workspaceId)
  });

export const useDailyStats = (workspaceId: string, range: '7d' | '30d') =>
  useQuery({
    queryKey: keys.daily(workspaceId, range),
    queryFn: () => statisticsApi.daily(workspaceId, range),
    enabled: Boolean(workspaceId)
  });

export const useGamesStats = (workspaceId: string) =>
  useQuery({
    queryKey: keys.games(workspaceId),
    queryFn: () => statisticsApi.games(workspaceId, {}),
    enabled: Boolean(workspaceId)
  });

export const useStatsSummary = () =>
  useQuery({ queryKey: ['statistics-summary'], queryFn: statisticsApi.summary });

export const useAdminUsers = (params: { search?: string; limit?: number; offset?: number }) =>
  useQuery({ queryKey: keys.adminUsers(params), queryFn: () => adminApi.users(params) });

export const useAdminUser = (userId: string) =>
  useQuery({
    queryKey: keys.adminUser(userId),
    queryFn: () => adminApi.user(userId),
    enabled: Boolean(userId)
  });

export const useAdminWorkspaces = (userId: string) =>
  useQuery({
    queryKey: keys.adminWorkspaces(userId),
    queryFn: () => adminApi.workspaces(userId),
    enabled: Boolean(userId)
  });

export const useAdminWords = (
  userId: string,
  workspaceId: string,
  params: { limit?: number; offset?: number }
) =>
  useQuery({
    queryKey: keys.adminWords(userId, workspaceId, params),
    queryFn: () => adminApi.words(userId, workspaceId, params),
    enabled: Boolean(userId && workspaceId)
  });
