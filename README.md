# Projeto Docker — Sistemas Operacionais

Infraestrutura Docker completa para uma aplicação web Node.js com Express.js integrada a um banco de dados MySQL com persistência em volume Docker.

## Objetivo da atividade

Aplicar conceitos de Sistemas Operacionais por meio da construção de uma infraestrutura conteinerizada com:

- aplicação web Node.js;
- framework Express.js;
- banco de dados MySQL;
- rede Docker dedicada;
- volume Docker dedicado;
- execução com usuário não-root;
- limite de memória para o container da aplicação;
- comandos de validação e geração de evidências.

## Conceitos de Sistemas Operacionais aplicados

### Sistema Operacional como máquina estendida

O Docker oferece uma interface padronizada para executar a aplicação, escondendo detalhes de baixo nível do sistema hospedeiro. A aplicação Node.js enxerga um ambiente Linux isolado, com sistema de arquivos, rede, processos e variáveis de ambiente próprios.

### Sistema Operacional como gerenciador de recursos

O container `app` possui limite de memória de `128 MB`, definido em `docker-compose.yml` por `mem_limit: 128m`. Assim, o Docker controla o uso de recursos computacionais e impede que a aplicação consuma memória sem limite.

### Processos

O Node.js executa o arquivo `server.js` como processo principal do container. A rota `GET /info` retorna informações obtidas diretamente pelo Node.js:

- `process.pid`;
- `process.uptime()`;
- `os.cpus().length`.

### Sistema de arquivos

O MySQL grava seus dados em `/var/lib/mysql`. Esse diretório está associado ao volume Docker `mysql_data`, garantindo persistência mesmo que o container do banco seja removido e criado novamente.

### Redes

Os containers `app` e `mysql` estão conectados à rede Docker dedicada `so_network`. A aplicação acessa o banco pelo nome do serviço `mysql`, usando resolução DNS interna do Docker. Apenas a aplicação publica porta para acesso externo.

### Virtualização

Os containers compartilham o kernel do sistema hospedeiro, mas executam processos isolados em ambientes próprios. Isso representa virtualização em nível de sistema operacional, mais leve que máquinas virtuais tradicionais.

### Segurança

O Dockerfile utiliza a imagem leve `node:20-alpine`, cria o usuário `appuser` e executa a aplicação com `USER appuser`, evitando root em produção. O Compose também aplica `no-new-privileges` e remove capacidades Linux com `cap_drop: ALL` no container da aplicação.

## Estrutura do projeto

```text
projeto-docker/
├── docker-compose.yml
├── README.md
├── evidencias/
│   ├── docker-ps.txt
│   ├── docker-stats.txt
│   ├── docker-inspect-app.txt
│   ├── logs-app.txt
│   └── print-navegador.png
└── app/
    ├── Dockerfile
    ├── package.json
    └── server.js
```

> **Observação:** os arquivos `.txt` e `.png` dentro de `evidencias/` devem ser gerados após executar os containers, usando os comandos da seção "Evidências".

## Arquivos principais

### `docker-compose.yml`

Define os serviços `app` e `mysql`, a rede `so_network`, o volume `mysql_data`, a variável de ambiente `ALUNO`, a dependência entre containers, a política de restart e o limite de memória de `128 MB` para a aplicação.

### `app/Dockerfile`

Constrói a imagem da aplicação Node.js usando `node:20-alpine`, instala dependências, cria usuário não-root, expõe somente a porta `3000` e inicia a aplicação com `node server.js`.

### `app/server.js`

Implementa:

- rota `GET /`;
- rota `GET /info`;
- rota extra `GET /db` para demonstrar a conexão com MySQL;
- leitura da variável de ambiente `ALUNO`;
- coleta dinâmica de informações do sistema com o módulo nativo `os`;
- conexão com MySQL usando `mysql2`.

## Como executar

Entre na pasta do projeto:

```bash
cd projeto-docker
```

Construa e suba os containers:

```bash
docker compose up -d --build
```

Liste os containers em execução:

```bash
docker ps
```

Veja o consumo de recursos:

```bash
docker stats --no-stream
```

Veja os logs da aplicação:

```bash
docker logs app
```

Para parar os containers:

```bash
docker compose down
```

Para parar e remover também o volume do MySQL:

```bash
docker compose down -v
```

## Como testar

Com navegador:

```text
http://localhost:3000/
http://localhost:3000/info
http://localhost:3000/db
```

Com `curl`:

```bash
curl http://localhost:3000/
curl http://localhost:3000/info
curl http://localhost:3000/db
```

Resposta esperada de `GET /`:

```json
{
  "disciplina": "Sistemas Operacionais",
  "aluno": "Marco Leone Merini",
  "hostname": "container-id",
  "plataforma": "linux",
  "arquitetura": "x64"
}
```

Resposta esperada de `GET /info`:

```json
{
  "pid": 1,
  "uptime": 123,
  "cpus": 4
}
```

> Os valores de `hostname`, `uptime` e `cpus` podem variar conforme o ambiente.

## Evidências

Crie os arquivos de evidência depois que os containers estiverem em execução.

No Linux, macOS ou PowerShell, dentro da pasta `projeto-docker`, execute:

```bash
docker ps > evidencias/docker-ps.txt
docker stats --no-stream > evidencias/docker-stats.txt
docker inspect app > evidencias/docker-inspect-app.txt
docker logs app > evidencias/logs-app.txt
```

Para gerar `print-navegador.png`:

1. Abra `http://localhost:3000/` no navegador.
2. Tire um print da tela mostrando o JSON retornado.
3. Salve a imagem como:

```text
evidencias/print-navegador.png
```

## Questões da atividade

### Qual a diferença entre imagem e container?

Imagem é o modelo pronto e imutável usado para criar containers. Ela contém o sistema de arquivos da aplicação, dependências, configurações e o comando de inicialização. Container é uma instância em execução dessa imagem, com processo, rede, variáveis de ambiente e camada de escrita próprios.

Neste projeto, a imagem da aplicação é construída a partir do `Dockerfile`, enquanto o container `app` é a execução real dessa imagem.

### Qual processo está executando dentro do container?

Dentro do container `app`, o processo principal é o Node.js executando o arquivo `server.js`.

O comando definido no Dockerfile é:

```bash
node server.js
```

Esse processo inicia o servidor Express.js e responde às rotas `GET /`, `GET /info` e `GET /db`.

### O container possui kernel próprio? Justifique.

Não. O container não possui kernel próprio. Ele compartilha o kernel do sistema operacional hospedeiro.

O Docker isola processos, sistema de arquivos, rede e recursos usando funcionalidades do próprio kernel, como namespaces e cgroups. Por isso, containers são mais leves que máquinas virtuais, pois não precisam carregar um sistema operacional completo com kernel separado.

### Qual recurso foi limitado na sua infraestrutura?

O recurso limitado foi a memória RAM do container da aplicação.

No `docker-compose.yml`, o serviço `app` possui:

```yaml
mem_limit: 128m
memswap_limit: 128m
```

Isso limita o uso de memória da aplicação a `128 MB`.

### Qual a finalidade do volume Docker utilizado?

O volume Docker `mysql_data` é utilizado para persistir os dados do MySQL.

Sem o volume, os dados gravados pelo banco poderiam ser perdidos ao remover o container. Com o volume, os arquivos do banco em `/var/lib/mysql` continuam armazenados mesmo se o container `mysql` for recriado.

### Qual a finalidade da rede Docker criada?

A rede Docker `so_network` permite a comunicação isolada entre os containers `app` e `mysql`.

Com essa rede, a aplicação consegue acessar o banco usando o nome do serviço `mysql` como hostname interno. Isso evita expor a porta do banco de dados para fora da infraestrutura Docker.

### Por que executar aplicações como usuário não-root?

Executar aplicações como usuário não-root reduz riscos de segurança.

Se uma falha na aplicação for explorada, o invasor terá permissões limitadas dentro do container. Isso diminui a chance de alterações indevidas em arquivos sensíveis, instalação de pacotes, escalonamento de privilégios ou impacto maior no ambiente.

Neste projeto, o Dockerfile cria e usa o usuário `appuser`.

### Por que Docker não é uma máquina virtual?

Docker não é uma máquina virtual porque não virtualiza um hardware completo nem executa um kernel próprio para cada container.

Máquinas virtuais possuem sistema operacional completo, kernel separado e são executadas sobre um hypervisor. Containers Docker compartilham o kernel do hospedeiro e isolam apenas os processos e recursos necessários. Por isso, containers costumam ser mais leves, rápidos para iniciar e consumir menos recursos.

### O que representa o PID exibido na rota `/info`?

O PID exibido na rota `/info` representa o identificador do processo Node.js em execução dentro do container.

Esse valor é obtido com:

```javascript
process.pid
```

No container, normalmente esse processo aparece como PID `1`, pois é o processo principal responsável por manter o container em execução.

### Cite três conceitos de Sistemas Operacionais presentes neste projeto.

Três conceitos de Sistemas Operacionais presentes neste projeto são:

- **Processos:** representados pela execução do Node.js dentro do container;
- **Sistema de arquivos:** representado pelo uso do volume Docker para persistência do MySQL;
- **Redes:** representadas pela comunicação entre `app` e `mysql` na rede Docker `so_network`.

Também aparecem conceitos como gerenciamento de memória, segurança, virtualização em nível de sistema operacional e isolamento de recursos.