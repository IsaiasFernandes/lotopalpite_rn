import { useQueryClient } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { getDb, migrations } from '@/core/database';
import { LOTERIA_IDS } from '@/core/domain';

import { getConcursoDao } from './container';
import { chavesDeQuery } from './hooks';
import {
  carregarUltimaSyncPersistida,
  registrarTarefaDeBackground,
  sincronizarLoterias,
} from './sync';

export function DataProvider(props: { children: React.ReactNode }): React.JSX.Element {
  const db = getDb();
  const { success, error } = useMigrations(db, migrations);
  const queryClient = useQueryClient();
  const inicializadoRef = useRef(false);

  useEffect(() => {
    if (!success || inicializadoRef.current) return;
    inicializadoRef.current = true;

    const inicializar = async () => {
      await carregarUltimaSyncPersistida();
      await registrarTarefaDeBackground();

      try {
        const vazio = await getConcursoDao().estaVazio();
        if (!vazio) return;

        await sincronizarLoterias(LOTERIA_IDS);

        await Promise.all(
          LOTERIA_IDS.flatMap((loteria) => [
            queryClient.invalidateQueries({ queryKey: chavesDeQuery.concursos(loteria) }),
            queryClient.invalidateQueries({ queryKey: chavesDeQuery.ultimo(loteria) }),
          ]),
        );
      } catch {
        // Erros na verificação ou sincronização inicial não devem derrubar a aplicação.
      }
    };

    void inicializar();
  }, [success, queryClient]);

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          Erro ao inicializar o banco de dados: {error.message}
        </Text>
      </View>
    );
  }

  if (!success) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
      </View>
    );
  }

  return <>{props.children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    textAlign: 'center',
  },
});
