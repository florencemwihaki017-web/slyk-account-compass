// SLYK non-trading research observer. This is NOT an execution EA.
#property strict
#property version "0.10"
input string BrokerSymbol = "XAUUSD";
input int HeartbeatSeconds = 15;
string symbol;
int OnInit() {
   symbol = BrokerSymbol;
   if (!SymbolSelect(symbol, true)) { Print("SLYK NOT READY: broker symbol missing"); return INIT_FAILED; }
   if (HeartbeatSeconds < 5) return INIT_PARAMETERS_INCORRECT;
   EventSetTimer(HeartbeatSeconds);
   Print("SLYK OBSERVER ONLY: no network gateway, no orders, no trading authorization.");
   return INIT_SUCCEEDED;
}
void OnDeinit(const int reason) { EventKillTimer(); }
void OnTick() { /* Intentionally no trading. */ }
void OnTimer() {
   MqlTick tick;
   if (!SymbolInfoTick(symbol, tick)) { Print("SLYK: tick unavailable"); return; }
   PrintFormat("SLYK LOCAL OBSERVER: %s bid=%.5f ask=%.5f spread=%.5f tick_size=%.5f tick_value=%.5f volume_min=%.2f volume_max=%.2f volume_step=%.2f contract=%.2f stops=%d freeze=%d balance=%.2f equity=%.2f free_margin=%.2f",
      symbol, tick.bid, tick.ask, tick.ask-tick.bid,
      SymbolInfoDouble(symbol,SYMBOL_TRADE_TICK_SIZE), SymbolInfoDouble(symbol,SYMBOL_TRADE_TICK_VALUE),
      SymbolInfoDouble(symbol,SYMBOL_VOLUME_MIN), SymbolInfoDouble(symbol,SYMBOL_VOLUME_MAX),
      SymbolInfoDouble(symbol,SYMBOL_VOLUME_STEP), SymbolInfoDouble(symbol,SYMBOL_TRADE_CONTRACT_SIZE),
      (int)SymbolInfoInteger(symbol,SYMBOL_TRADE_STOPS_LEVEL), (int)SymbolInfoInteger(symbol,SYMBOL_TRADE_FREEZE_LEVEL),
      AccountInfoDouble(ACCOUNT_BALANCE), AccountInfoDouble(ACCOUNT_EQUITY), AccountInfoDouble(ACCOUNT_MARGIN_FREE));
}
