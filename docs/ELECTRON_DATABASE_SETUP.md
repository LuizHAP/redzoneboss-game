# Electron Database Setup Guide

## Overview

Este guia documenta a migração completa do banco de dados SQLite do controle de versão (git) para um sistema de banco de dados local gerado automaticamente durante a instalação e execuções do aplicativo Electron.

## Motivation

### Problemas da Abordagem Atual

1. **Arquivos binários no Git**: Banco de dados SQLite (`*.db`, `*.db-wal`, `*.db-shm`) estão versionados
2. **Conflitos de Desenvolvimento**: Múltiplos desenvolvedores podem gerar bancos diferentes
3. **Dados do Usuário Versionados**: Seeds com dados NFL desnecessariamente no repositório
4. **Sem Controle de Versão do Usuário**: Não sabemos qual versão do seed foi aplicada na instalação do usuário

### Benefícios da Nova Abordagem

1. **Repositório Limpo**: Apenas código versionado, sem arquivos binários
2. **Instalação Automática**: Banco criado na primeira execução
3. **Atualizações Transparentes**: Migrations aplicadas automaticamente
4. **Controle de Versão**: Sabemos exatamente qual versão do banco cada usuário tem

## Architecture

### Localizações do Banco de Dados

| Ambiente          | Localização                                   | Uso                   |
| ----------------- | --------------------------------------------- | --------------------- |
| Desenvolvimento   | `./data/endzone.db`                           | Desenvolvimento local |
| Produção Electron | `app.getPath('userData')/database/endzone.db` | Aplicativo instalado  |
| Testes            | `:memory:`                                    | Testes automatizados  |

### Fluxo de Inicialização

```
┌─────────────────┐
│ App Electron    │
│ Inicia         │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Verifica se DB  │
│ Existe?        │
└─────────┬───────┘
          │ Não
          ▼
┌─────────────────┐     ┌─────────────────┐
│ Cria DB vazio   │────▶│ Aplica Migrations│
└─────────┬───────┘     └─────────────────┘
          │                     │
          │ Sim                 ▼
          ▼           ┌─────────────────┐
┌─────────────────┐ │ Aplica Seed     │
│ Verifica Versão │ │ Inicial         │
└─────────┬───────┘ └─────────────────┘
          │
          ▼
┌─────────────────┐
│ Registra Meta   │
│ Dados          │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Inicia Backend  │
└─────────────────┘
```

## Implementation Phases

### Fase 1: Preparação e Infraestrutura

#### 1.1 Atualizar .gitignore

```gitignore
# Database files (adicionar se não existir)
*.db
*.db-wal
*.db-shm

# Database directories
/data/
packages/backend/data/

# User data directories (para desenvolvimento)
*.sqlite
*.sqlite3
```

#### 1.2 Criar Schema de Metadados

```typescript
// packages/backend/src/db/migrations/meta-schema.ts
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const migrationMeta = sqliteTable('__migration_meta', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  seedVersion: text('seed_version').notNull(),
  seedAppliedAt: text('seed_applied_at').notNull(),
  appVersion: text('app_version').notNull(),
  migrationVersion: text('migration_version').notNull(),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
});
```

## Developer Workflow

### Adicionando Novas Colunas

1. **Modificar Schema**

   ```bash
   # Editar arquivo em packages/backend/src/db/schema/
   vim packages/backend/src/db/schema/players.ts
   ```

2. **Gerar Migration**

   ```bash
   npm run db:generate
   ```

3. **Testar Localmente**

   ```bash
   # Testar com banco em memória
   npm run dev:memory-db

   # Ou testar com banco isolado
   npm run db:reset
   ```

4. **Verificar**

   ```bash
   npm run test:backend
   npm run db:seed:verify
   ```

5. **Commit**
   ```bash
   git add packages/backend/src/db/schema/players.ts
   git add packages/backend/src/db/migrations/0004_*.sql
   git commit -m "Add player injury status column"
   ```

### Desenvolvimento de Features

```bash
# Iniciar com banco de desenvolvimento isolado
npm run dev:shared-db

# Resetar completamente
npm run db:reset

# Criar backup antes de mudanças grandes
npm run db:backup

# Testar com diferentes configurações
DATABASE_PATH=./test.db npm run dev:backend
```

## User Experience

### Primeira Execução

1. **Usuário instala o aplicativo**
2. **App inicia** → Mostra "Initializing database..."
3. **Banco é criado** → Aplica migrations automaticamente
4. **Seed inicial aplicado** → 32 times, 1.696 jogadores carregados
5. **App abre normalmente** → Usuário nem percebe o processo

### Atualizações do Aplicativo

1. **Nova versão instalada** → Detecta migrations pendentes
2. **Backup automático** → Segurança dos dados do usuário
3. **Aplica migrations** → Transparente para usuário
4. **Atualiza seed se necessário** → Novos dados disponíveis
5. **Continua normal** → Usuário usa app com novos recursos

## Migration Process

### Removendo Banco Atual do Git

1. **Fazer backup**

   ```bash
   cp packages/backend/data/endzone.db ./backup-current.db
   ```

2. **Remover do versionamento**

   ```bash
   git rm --cached packages/backend/data/endzone.db*
   git rm --cached data/endzone.db*
   ```

3. **Adicionar ao .gitignore** (se não existir)

   ```gitignore
   *.db
   *.db-wal
   *.db-shm
   packages/backend/data/
   data/
   ```

4. **Commit das mudanças**
   ```bash
   git add .gitignore
   git commit -m "Remove database files from version control"
   ```

## Troubleshooting

### Problemas Comuns

#### 1. "Database already exists" Error

```bash
# Verificar se banco existe
ls -la ~/.endzone-simulator/database/

# Resetar se necessário
rm -rf ~/.endzone-simulator/database/*
npm run dev:electron
```

#### 2. Migration Errors

```bash
# Verificar status
npm run db:migrate:status

# Rollback manual (desenvolvimento)
npm run db:reset

# Restore from backup (produção)
# Via código ou manualmente
```

#### 3. Permission Errors

```bash
# Verificar permissões do diretório userData
ls -la ~/Library/Application\ Support/Endzone\ Simulator/  # macOS
ls -la ~/.config/endzone-simulator/                      # Linux
ls -la %APPDATA%/Endzone\ Simulator/                      # Windows
```

### Ferramentas de Debug

```bash
# Abrir banco com Drizzle Studio
npm run db:studio

# Verificar schema
npm run db:check

# Inspecionar migrations
ls -la packages/backend/src/db/migrations/

# Ver logs do Electron
# Em desenvolvimento: console do dev tools
# Em produção: logs em userData/logs/
```

### Environment Variables Úteis

```bash
# Forçar localização do banco
export DATABASE_PATH="/custom/path/endzone.db"

# Modo verbose de database
export DATABASE_VERBOSE=true

# Desabilitar auto-initialização
export DATABASE_AUTO_INIT=false
```

---

## Quick Reference

### Commands Essenciais

```bash
# Desenvolvimento
npm run dev                 # Development normal
npm run dev:shared-db       # DB compartilhado
npm run dev:memory-db       # DB em memória

# Database management
npm run db:migrate          # Aplicar migrations
npm run db:seed             # Aplicar seeds
npm run db:reset           # Reset completo

# Electron
npm run dev:desktop         # App Electron
npm run electron:build      # Build para distribuição

# Backup/Recovery
npm run db:backup          # Criar backup
npm run db:restore         # Restaurar backup
npm run db:clean           # Limpar backups antigos
```

### File Locations

```bash
# Development
./packages/backend/data/endzone.db

# Production (Electron)
macOS:  ~/Library/Application Support/Endzone Simulator/database/endzone.db
Linux:  ~/.config/endzone-simulator/database/endzone.db
Windows: %APPDATA%/Endzone Simulator/database/endzone.db

# Backups
<userData>/backups/endzone-YYYY-MM-DD-HH-MM-SS.db
```

### Database Version Check

```bash
# Ver versão atual do banco
sqlite3 ~/.endzone-simulator/database/endzone.db \
  "SELECT seed_version, migration_version, app_version FROM __migration_meta ORDER BY id DESC LIMIT 1;"
```

---

_Last updated: 2025-01-15_
_Version: 1.0.0_
