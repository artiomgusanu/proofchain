-- Cria uma base de dados dedicada aos testes automáticos quando o contentor arranca pela primeira vez.
SELECT 'CREATE DATABASE proofchain_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'proofchain_test')\gexec
