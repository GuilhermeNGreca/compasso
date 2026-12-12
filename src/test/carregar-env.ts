// Os testes usam o mesmo .env.local do sistema (conexão com o banco local).
// O Next.js não lê o .env.local durante testes, então usamos o leitor do próprio Node.
process.loadEnvFile('.env.local');
