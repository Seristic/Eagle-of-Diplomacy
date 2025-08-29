module.exports = class Event {
  constructor(client, option) {
    this.client = client;
    this.name = option.name;
    this.once = option.once || false;
  }

  async execute(...args) {
    return await Promise.resolve();
  }
};
