# DiscordJS-v14-Bot-Template

A modern, scalable Discord bot template built with Discord.js v14, featuring premium system, advanced performance monitoring, MongoDB, multi-language support, live command reloading, and robust error handling.

## Features

- **Premium System**: Complete premium code generation, redemption, and management system
- **Performance Monitoring**: Advanced system monitoring with multiple display modes and automated updates
- **Slash Commands**: 15+ commands organized into admin, dev, and general categories
- **Hybrid Sharding**: Scales efficiently using `discord-hybrid-sharding`
- **MongoDB Integration**: Stores data with Mongoose including premium status tracking
- **Multi-Language Support**: Uses `i18next` with English (`en.json`) and Polish (`pl.json`) translations
- **Auto-Reload**: Automatically restarts the bot when any source file is saved (development mode only)
- **Live Command Reload**: Automatically reloads modified commands in development mode
- **Error Management**: Detailed error logging with ASCII banners and webhook notifications
- **Enhanced Console**: ASCII art and structured logs for startup and command loading
- **Advanced Logging System**: Emoji-based logging with file origin tracking and webhook integration
- **BaseCommand Structure**: Class-based command structure for better organization and maintainability
- **Deployment Scripts**: Easy command deployment and management scripts
- **Security**: Bot owner verification for sensitive operations

## Advanced Logging System

The bot features an advanced logging system inspired by modern Discord.js handlers:

### Log Levels with Emojis

- 🛑 **Error**: Critical errors with webhook notifications
- ⚠️ **Warn**: Warnings with webhook notifications
- ✉️ **Info**: General information
- ✅ **Success**: Successful operations
- 🐛 **Debug**: Debug information
- 🛑 **Custom**: Custom messages

### Logging Features

- **File Origin Tracking**: Automatically detects which file triggered the log
- **Webhook Integration**: Sends error/warning logs to Discord webhooks
- **Structured Output**: Consistent formatting with timestamps and metadata
- **Daily Rotation**: Automatic log file rotation with Winston
- **Cluster/Sharding Support**: Includes cluster and shard information

### Example Log Output

```text
12:34:56  ✅  [interactionCreate.js] | Command executed successfully (Guild: 123456789, User: 987654321)
12:34:57  🛑  [errorManager.js] | ReferenceError: formatResult is not defined (Guild: 123456789, User: 987654321)
```

## Package.json Scripts

The bot includes comprehensive npm scripts for development and deployment:

### Development Scripts

```bash
npm run dev              # Development mode with clustering and auto-reload
npm run dev:simple       # Simple development mode (single process)
npm run dev:cluster      # Development mode with cluster support
```

### Deployment Scripts

```bash
npm run deploy           # Deploy commands to dev guilds
npm run deploy:global    # Deploy commands globally (takes up to 1 hour)
npm run deploy:guild     # Deploy commands to dev guilds
```

### Management Scripts

```bash
npm run destroy:global   # Delete all global commands
npm run destroy:guild    # Delete all guild commands
npm run logs             # View current log file
npm run clean            # Clean all log files
```

### Production Script

```bash
npm start                # Production mode with clustering
```

## Trans Rights

### 🚨 IMPORTANT: Trans Rights Enforcement

This project is committed to trans rights and inclusivity. By using this bot template, you agree to:

- **Never include transphobic content** in your bot or its features
- **Respect all gender identities** and use correct pronouns
- **Maintain inclusive language** throughout your implementation
- **Comply with our Code of Conduct** for trans rights enforcement

**Trans rights are human rights.** Any violation of this commitment will result in **immediate license termination** under the SOLACE License.

### 📋 Code of Conduct

See our [Code of Conduct](CODE_OF_CONDUCT.md) for detailed guidelines on trans rights, prohibited conduct, and enforcement procedures.

We stand in solidarity with the transgender community. Everyone deserves to live authentically and be treated with respect and dignity, regardless of gender identity. 🏳️‍⚧️

## Prerequisites

- **Node.js**: v24.3.0 or v18 (recommended for stability).
- **MongoDB**: Local instance or MongoDB Atlas.
- **Discord Bot**: Token and webhook URL from [Discord Developer Portal](https://discord.com/developers/applications).
- **Git**: For version control.

## Setup

1. **Clone the Repository**:

   ```bash
   git clone https://github.com/Seristic/DiscordJS-v14-Bot-Template.git
   cd DiscordJS-v14-Bot-Template
   ```

2. **Install Dependencies**:

   ```bash
   npm install discord.js@14 discord-hybrid-sharding mongoose i18next i18next-fs-backend chalk@4 winston winston-daily-rotate-file discord-webhook-node chokidar figlet ascii-table
   ```

3. **Configure `config.json`**:
   Create `config.json` in the root directory:

   ```json
   {
     "DISCORD_TOKEN": "your-discord-bot-token",
     "CLIENT_ID": "your-client-id",
     "DEV_GUILD_ID": "your-dev-guild-id",
     "BOT_OWNER_ID": "your-user-id",
     "DATABASE_URL": "mongodb://localhost:27017/bot-template",
     "WEBHOOK_URL": "your-discord-webhook-url"
   }
   ```

   - Generate `DISCORD_TOKEN` and `CLIENT_ID` from the [Discord Developer Portal](https://discord.com/developers/applications).
   - Create a webhook in your Discord server for `WEBHOOK_URL` (optional).
   - Use MongoDB Atlas or a local MongoDB instance for `DATABASE_URL`.

4. **Create Language Files**:
   Ensure `languages/en.json` and `languages/es.json` exist:

   ```json
   {
     "translation": {}
   }
   ```

5. **Deploy Commands**:

   ```bash
   node deploy-commands.js
   ```

6. **Run the Bot**:

   **Production mode (with clustering)**:

   ```bash
   npm start
   ```

   **Development mode (with clustering and auto-reload)**:

   ```bash
   npm run dev
   ```

   **Simple development mode (single process, no clustering)**:

   ```bash
   npm run dev:simple
   ```

## Usage

### Running the Bot

**Production mode (with clustering)**:

```bash
npm start
```

**Development mode (with clustering and auto-reload)**:

```bash
npm run dev
```

**Simple development mode (single process, no clustering)**:

```bash
npm run dev:simple
```

### Bot Features

- **Commands**: Type `/` in your Discord server to see available commands:
  - **Admin Commands**: `/performance`, `/monitor`
  - **Dev Commands**: `/eval`, `/reload`, `/premium-generate`, `/premium-redeem`, `/premium-add-server`, `/premium-remove-server`, `/premium-list-code`, `/premium-list-server`, `/premium-remove-code`, `/checkpremium`, `/setpremium`, `/removepremium`, `/setlanguage`
  - **General Commands**: `/premium-redeem`
- **Auto-Reload**: The bot automatically restarts when you save any file in the `src/` directory (development mode only).
- **Live Command Reload**: Edit command files in `src/commands/` during development to trigger automatic reloads.
- **Clustering**: Supports multiple shards and clusters for better performance.
- **Premium System**: Generate, redeem, and manage premium codes for server access
- **Performance Monitoring**: Real-time system monitoring with automated updates

### Auto-Reload Setup

1. **Install dev dependencies**:

   ```bash
   npm install
   ```

2. **Enable auto-reload** in `config.json\*\*:

   ```json
   {
     "AUTO_RELOAD_ENABLED": true
   }
   ```

3. **Run in development mode**:

   ```bash
   npm run dev
   ```

When you save any `.js` or `.json` file in the `src/` directory, the bot will automatically restart with visual feedback in the console.

- **Logs**: Check `logs/bot-YYYY-MM-DD.log` for detailed logs or webhook notifications for errors/warnings.

## Premium System

The bot includes a comprehensive premium system for managing server access:

### Premium Commands

**For Bot Owners (Admin):**

- `/premium-generate` - Create premium codes with custom duration and usage limits
- `/premium-add-server` - Grant premium access to specific servers
- `/premium-remove-server` - Revoke premium access from servers
- `/premium-list-code` - View all active premium codes
- `/premium-list-server` - View all servers with premium access
- `/premium-remove-code` - Delete specific premium codes
- `/setpremium` - Grant premium to current server
- `/removepremium` - Revoke premium from current server

**For All Users:**

- `/checkpremium` - Check if current server has premium access
- `/premium-redeem` - Redeem a premium code for server access

### Premium Features

- **Code Generation**: Create time-limited premium codes with usage limits
- **Server Management**: Add/remove premium access for specific servers
- **Database Tracking**: All premium status stored in MongoDB
- **Expiration Handling**: Automatic premium expiration and cleanup
- **Security**: Bot owner verification for all management operations

## Performance Monitoring

Advanced system monitoring with real-time metrics and automated updates:

### Performance Commands

- `/performance` - Display comprehensive system metrics:

  - **embed**: Basic performance overview
  - **detailed**: Complete system analysis (CPU, memory, network, disk)
  - **export**: JSON export of all metrics
  - **pin**: Pin performance monitor to channel
  - **update**: Update existing pinned monitor

- `/monitor` - Performance monitoring controls:
  - Start/stop monitoring
  - View monitoring status
  - Adjust monitoring intervals

### Monitored Metrics

- **System**: CPU usage, memory usage, load average, uptime
- **Process**: Node.js version, heap usage, event loop lag, GC stats
- **Discord**: Ping, server count, user count, command statistics
- **Database**: Connection status, response times
- **Network**: Interface statistics and active connections
- **Disk**: Usage statistics and available space

### Automated Monitoring

- Memory monitoring with configurable thresholds
- Automatic garbage collection when needed
- Warning and critical alerts
- Configurable check intervals (default: 2 minutes)
- Webhook notifications for alerts

## Example Output

```text
Chalk colors: { red: true, yellow: true, cyan: true, green: true, magenta: true }
     ____        __
    / __ )____  / /_
   / __  / __ \/ __/
  / /_/ / /_/ / /_
 /_____/\____/\__/
===========================
| Initializing Discord bot |
===========================
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Logger and Error Manager initialized
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Loading slash commands...
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Scanning commands directory
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Processing folder: admin
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: monitor from admin
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: performance from admin
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Processing folder: dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: checkpremium from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: eval from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: premium-add-server from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: premium-generate from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: premium-list-code from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: premium-list-server from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: premium-remove-code from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: premium-remove-server from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: reload from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: removepremium from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: setlanguage from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: setpremium from dev
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Processing folder: general
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Successfully loaded command: premium-redeem from general
[2025-08-29 11:22:08] [Cluster N/A | Shard N/A] INFO: Completed loading 15 commands
.--------------------------------------------.
|              Commands Loaded               |
|--------------------------------------------|
| Category |     Command Name      | Status  |
|----------|-----------------------|---------|
| admin    | monitor               | Success |
| admin    | performance           | Success |
| dev      | checkpremium          | Success |
| dev      | eval                  | Success |
| dev      | premium-add-server    | Success |
| dev      | premium-generate      | Success |
| dev      | premium-list-code     | Success |
| dev      | premium-list-server   | Success |
| dev      | premium-remove-code   | Success |
| dev      | premium-remove-server | Success |
| dev      | reload                | Success |
| dev      | removepremium         | Success |
| dev      | setlanguage           | Success |
| dev      | setpremium            | Success |
| general  | premium-redeem        | Success |
'--------------------------------------------'
===========================
| Loaded 15 commands |
===========================
[2025-08-29 11:22:09] [Cluster N/A | Shard N/A] INFO: Bot logged in as Bot Template#2826
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on contributing to this project.

**All contributors must comply with our [Code of Conduct](CODE_OF_CONDUCT.md)**, which includes strict requirements for trans rights and inclusive content preservation.

## License

This project is licensed under the [SOLACE LICENSE](LICENSE), which includes our [Code of Conduct](CODE_OF_CONDUCT.md) for trans rights enforcement.

**Important**: Both the SOLACE License and Code of Conduct are legally binding. The Code of Conduct specifically enforces trans rights and inclusive content preservation as required by Article 3.2 of the SOLACE License.
