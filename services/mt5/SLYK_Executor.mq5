// SLYK official-terminal bridge. Source must be compiled and demo-verified before execution is enabled.
#property strict
#property version "0.20"
#include <Trade/Trade.mqh>
input string SlykBaseUrl = "";
input string SlykAccountId = "";
input string TerminalPairingKey = "";
input string ExpectedLogin = "";
input string ExpectedServer = "";
input string BrokerSymbol = "XAUUSD";
input int HeartbeatSeconds = 15;
input bool AllowExecution = false; // Local consent; server verification is independently required.
input double MaximumLot = 0.01;
input double MaximumSpread = 1.0;
CTrade trade;
string operating_state="stopped", base, journal_dir, sequence_name;
string pending_files[];
bool enabled=false;
string Q(string s){ StringReplace(s,"\\","\\\\");StringReplace(s,"\"","\\\"");StringReplace(s,"\r","\\r");StringReplace(s,"\n","\\n");StringReplace(s,"\t","\\t");return "\""+s+"\""; }
string N(double n){return DoubleToString(n,8);}
string B(bool b){return b?"true":"false";}
string Ticket(ulong t){return (string)t;}
bool AccountMatches(){return (string)AccountInfoInteger(ACCOUNT_LOGIN)==ExpectedLogin && AccountInfoString(ACCOUNT_SERVER)==ExpectedServer;}
bool Connected(){return AccountMatches() && (bool)TerminalInfoInteger(TERMINAL_CONNECTED);}
bool TradeAllowed(){return Connected() && (bool)AccountInfoInteger(ACCOUNT_TRADE_ALLOWED) && (bool)AccountInfoInteger(ACCOUNT_TRADE_EXPERT) && (bool)MQLInfoInteger(MQL_TRADE_ALLOWED) && (bool)TerminalInfoInteger(TERMINAL_TRADE_ALLOWED);}
string Mode(){return AccountInfoInteger(ACCOUNT_TRADE_MODE)==ACCOUNT_TRADE_MODE_DEMO?"demo":"live";}
int Post(string path,string body,string &reply){
 char bytes[],result[];string headers;
 int n=StringToCharArray(body,bytes,0,WHOLE_ARRAY,CP_UTF8);if(n>0)ArrayResize(bytes,n-1);
 int code=WebRequest("POST",base+path,"Content-Type: application/json\r\nAuthorization: Bearer "+TerminalPairingKey+"\r\n",5000,bytes,result,headers);
 reply=CharArrayToString(result,0,WHOLE_ARRAY,CP_UTF8);return code;
}
string PositionData(){
 string rows="";
 for(int i=0;i<PositionsTotal();i++){
  ulong ticket=PositionGetTicket(i);if(ticket==0)continue;
  if(rows!="")rows+=",";
  rows+="{\"ticket\":"+Q(Ticket(ticket))+",\"symbol\":"+Q(PositionGetString(POSITION_SYMBOL))+",\"side\":"+Q(PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY?"BUY":"SELL")+",\"volume\":"+N(PositionGetDouble(POSITION_VOLUME))+",\"entry_price\":"+N(PositionGetDouble(POSITION_PRICE_OPEN))+",\"current_price\":"+N(PositionGetDouble(POSITION_PRICE_CURRENT))+",\"stop_loss\":"+N(PositionGetDouble(POSITION_SL))+",\"take_profit\":"+N(PositionGetDouble(POSITION_TP))+",\"profit\":"+N(PositionGetDouble(POSITION_PROFIT))+"}";
 }
 return "["+rows+"]";
}
string DealData(double &today_profit){
 string rows="";today_profit=0;
 // Paginated complete history synchronization is not implemented. Latest 1000 broker deals only.
 if(!HistorySelect(0,TimeCurrent()))return "[]";
 MqlDateTime day;TimeToStruct(TimeCurrent(),day);day.hour=0;day.min=0;day.sec=0;datetime start=StructToTime(day);
 int count=0,total=HistoryDealsTotal();
 for(int i=total-1;i>=0;i--){
  ulong ticket=HistoryDealGetTicket(i);if(ticket==0)continue;
  long type=HistoryDealGetInteger(ticket,DEAL_TYPE);if(type!=DEAL_TYPE_BUY && type!=DEAL_TYPE_SELL)continue;
  long entry=HistoryDealGetInteger(ticket,DEAL_ENTRY);double profit=HistoryDealGetDouble(ticket,DEAL_PROFIT),commission=HistoryDealGetDouble(ticket,DEAL_COMMISSION),swap=HistoryDealGetDouble(ticket,DEAL_SWAP);
  datetime when=(datetime)HistoryDealGetInteger(ticket,DEAL_TIME);
  if(when>=start)today_profit+=profit+commission+swap;
  if(count>=1000)continue;
  string entry_name=entry==DEAL_ENTRY_IN?"IN":entry==DEAL_ENTRY_OUT?"OUT":entry==DEAL_ENTRY_INOUT?"INOUT":"OUT_BY";
  if(rows!="")rows+=",";
  rows+="{\"ticket\":"+Q(Ticket(ticket))+",\"position_ticket\":"+Q((string)HistoryDealGetInteger(ticket,DEAL_POSITION_ID))+",\"symbol\":"+Q(HistoryDealGetString(ticket,DEAL_SYMBOL))+",\"side\":"+Q(type==DEAL_TYPE_BUY?"BUY":"SELL")+",\"entry_kind\":"+Q(entry_name)+",\"volume\":"+N(HistoryDealGetDouble(ticket,DEAL_VOLUME))+",\"price\":"+N(HistoryDealGetDouble(ticket,DEAL_PRICE))+",\"profit\":"+N(profit)+",\"commission\":"+N(commission)+",\"swap\":"+N(swap)+",\"time\":"+(string)when+"}";count++;
 }
 return "["+rows+"]";
}
string ReadJournal(string path){int h=FileOpen(path,FILE_READ|FILE_TXT|FILE_ANSI);if(h==INVALID_HANDLE)return "";string s="";while(!FileIsEnding(h))s+=FileReadString(h);FileClose(h);return s;}
bool WriteJournal(string path,string value){int h=FileOpen(path,FILE_WRITE|FILE_TXT|FILE_ANSI);if(h==INVALID_HANDLE)return false;FileWriteString(h,value);FileFlush(h);FileClose(h);return true;}
string Result(string id,string status,ulong ticket,double price,uint retcode,string error){return "{\"command_id\":"+Q(id)+",\"status\":"+Q(status)+",\"ticket\":"+Q(Ticket(ticket))+",\"price\":"+N(price)+",\"retcode\":"+(string)retcode+",\"error\":"+Q(error)+"}";}
string PendingResults(){
 ArrayResize(pending_files,0);string rows="",name;long search=FileFindFirst(journal_dir+"\\*.json",name);
 if(search==INVALID_HANDLE)return "[]";
 do{
  string path=journal_dir+"\\"+name;if(FileIsExist(path+".acked"))continue;
  string content=ReadJournal(path);if(content=="")continue;
  int n=ArraySize(pending_files);if(n>=100)break;ArrayResize(pending_files,n+1);pending_files[n]=path;
  if(rows!="")rows+=",";rows+=content;
 }while(FileFindNext(search,name));FileFindClose(search);
 return "["+rows+"]";
}
bool Permit(string id){string reply;return Post("/api/public/mt5/permit","{\"command_id\":"+Q(id)+"}",reply)==200 && reply=="PERMIT";}
bool HasPosition(string symbol){for(int i=0;i<PositionsTotal();i++){if(PositionGetTicket(i)>0 && PositionGetString(POSITION_SYMBOL)==symbol)return true;}return false;}
bool ValidStops(string symbol,bool buy,double sl,double tp){
 MqlTick tick;if(!SymbolInfoTick(symbol,tick))return false;
 double point=SymbolInfoDouble(symbol,SYMBOL_POINT),step=SymbolInfoDouble(symbol,SYMBOL_TRADE_TICK_SIZE);
 double distance=MathMax((double)SymbolInfoInteger(symbol,SYMBOL_TRADE_STOPS_LEVEL),(double)SymbolInfoInteger(symbol,SYMBOL_TRADE_FREEZE_LEVEL))*point;
 if(step<=0 || sl<=0 || MathAbs(sl/step-MathRound(sl/step))>0.00001)return false;
 if(tp>0 && MathAbs(tp/step-MathRound(tp/step))>0.00001)return false;
 return buy?(tick.bid-sl>=distance && (tp==0 || tp-tick.ask>=distance)):(sl-tick.ask>=distance && (tp==0 || tick.bid-tp>=distance));
}
void Execute(string line){
 string f[];if(StringSplit(line,'|',f)!=9)return;
 string id=f[1],action=f[2],symbol=f[3];double lot=StringToDouble(f[4]),sl=StringToDouble(f[5]),tp=StringToDouble(f[6]);ulong position=(ulong)StringToInteger(f[7]);datetime expires=(datetime)StringToInteger(f[8]);
 string path=journal_dir+"\\"+id+".json";
 if(FileIsExist(path))return; // Durable intent survives terminal restarts; never blindly retry an uncertain order.
 if(!WriteJournal(path,Result(id,"uncertain",0,0,0,"Execution intent recorded; broker reconciliation required if interrupted")))return;
 string reason="";MqlTick tick;
 if(!enabled || !AllowExecution || !TradeAllowed() || Mode()!="demo" || TimeGMT()>expires || symbol!=BrokerSymbol)reason="Execution gate closed";
 else if(!SymbolInfoTick(symbol,tick) || tick.ask-tick.bid>MaximumSpread)reason="Market unavailable or spread limit exceeded";
 else if(lot<=0 || lot>MathMin(MaximumLot,0.01) || lot<SymbolInfoDouble(symbol,SYMBOL_VOLUME_MIN) || lot>SymbolInfoDouble(symbol,SYMBOL_VOLUME_MAX))reason="Invalid lot size";
 else {double step=SymbolInfoDouble(symbol,SYMBOL_VOLUME_STEP);if(step<=0 || MathAbs(lot/step-MathRound(lot/step))>0.00001)reason="Invalid volume step";}
 if(reason=="" && (action=="BUY" || action=="SELL")){
  double margin=0;ENUM_ORDER_TYPE side=action=="BUY"?ORDER_TYPE_BUY:ORDER_TYPE_SELL;
  if(HasPosition(symbol))reason="One position per symbol limit";
  else if(!ValidStops(symbol,action=="BUY",sl,tp))reason="Invalid broker stop distances";
  else if(!OrderCalcMargin(side,symbol,lot,action=="BUY"?tick.ask:tick.bid,margin) || margin<=0 || margin>AccountInfoDouble(ACCOUNT_MARGIN_FREE))reason="Insufficient or unknown margin";
 }else if(reason=="" && (action=="MODIFY" || action=="TRAIL" || action=="CLOSE")){
  if(position==0 || !PositionSelectByTicket(position) || PositionGetString(POSITION_SYMBOL)!=symbol)reason="Position not found";
  else if(action!="CLOSE"){
   bool buy=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY;double old=PositionGetDouble(POSITION_SL);
   if(!ValidStops(symbol,buy,sl,tp))reason="Invalid stop distances";
   else if(action=="TRAIL" && old>0 && (buy?sl<=old:sl>=old))reason="Trailing stop cannot widen";
  }
 }else if(reason=="" && action!="BUY" && action!="SELL")reason="Invalid instruction";
 if(reason=="" && !Permit(id))reason="Instruction revoked, expired or stopped";
 if(reason!=""){WriteJournal(path,Result(id,"rejected",0,0,0,reason));return;}
 bool sent=false;trade.SetAsyncMode(false);trade.SetExpertMagicNumber(1397512523);
 trade.SetTypeFillingBySymbol(symbol);trade.SetDeviationInPoints(10);
 if(action=="BUY")sent=trade.Buy(lot,symbol,0,sl,tp,"SLYK:"+StringSubstr(id,0,20));
 else if(action=="SELL")sent=trade.Sell(lot,symbol,0,sl,tp,"SLYK:"+StringSubstr(id,0,20));
 else if(action=="CLOSE")sent=trade.PositionClose(position);
 else sent=trade.PositionModify(position,sl,tp);
 uint code=trade.ResultRetcode();ulong deal=trade.ResultDeal();double price=trade.ResultPrice();string status="uncertain";
 if(sent && (code==TRADE_RETCODE_DONE || code==TRADE_RETCODE_DONE_PARTIAL)){
  if(action=="MODIFY" || action=="TRAIL"){
   if(PositionSelectByTicket(position) && MathAbs(PositionGetDouble(POSITION_SL)-sl)<SymbolInfoDouble(symbol,SYMBOL_POINT) && MathAbs(PositionGetDouble(POSITION_TP)-tp)<SymbolInfoDouble(symbol,SYMBOL_POINT)){status="confirmed";deal=position;price=PositionGetDouble(POSITION_PRICE_OPEN);}
  }else if(deal>0 && HistoryDealSelect(deal)){status="confirmed";price=HistoryDealGetDouble(deal,DEAL_PRICE);}
 }else if(code!=TRADE_RETCODE_TIMEOUT && code!=TRADE_RETCODE_CONNECTION && code!=TRADE_RETCODE_PLACED)status="rejected";
 WriteJournal(path,Result(id,status,deal,price,code,status=="confirmed"?"":trade.ResultRetcodeDescription()));
}
int OnInit(){
 if(StringFind(SlykBaseUrl,"https://")!=0 || StringLen(TerminalPairingKey)!=64 || StringLen(SlykAccountId)!=36 || !AccountMatches() || HeartbeatSeconds<15 || MaximumLot<=0 || MaximumLot>0.01)return INIT_PARAMETERS_INCORRECT;
 base=SlykBaseUrl;while(StringSubstr(base,StringLen(base)-1)=="/")base=StringSubstr(base,0,StringLen(base)-1);
 FolderCreate("SLYK");journal_dir="SLYK\\"+SlykAccountId;FolderCreate(journal_dir);sequence_name="SLYKSEQ."+SlykAccountId;
 if(!SymbolSelect(BrokerSymbol,true))return INIT_FAILED;
 trade.SetExpertMagicNumber(1397512523);EventSetTimer(HeartbeatSeconds);Print("SLYK terminal bridge started; execution requires local consent and verified server permission.");return INIT_SUCCEEDED;
}
void OnDeinit(const int reason){enabled=false;operating_state="stopped";EventKillTimer();}
void OnTick(){} // Never submit tick-driven orders outside authorized instructions.
void OnTimer(){
 enabled=false;
 if(!AccountMatches()){operating_state="stopped";return;}
 double seq=GlobalVariableCheck(sequence_name)?GlobalVariableGet(sequence_name)+1:1;GlobalVariableSet(sequence_name,seq);GlobalVariablesFlush();
 double realized;string deals=DealData(realized),results=PendingResults();
 string body="{\"login\":"+Q(ExpectedLogin)+",\"server\":"+Q(ExpectedServer)+",\"mode\":"+Q(Mode())+",\"sequence\":"+DoubleToString(seq,0)+",\"connected\":"+B(Connected())+",\"trade_allowed\":"+B(TradeAllowed())+",\"operating_state\":"+Q(operating_state)+",\"account\":{\"balance\":"+N(AccountInfoDouble(ACCOUNT_BALANCE))+",\"equity\":"+N(AccountInfoDouble(ACCOUNT_EQUITY))+",\"floating_pl\":"+N(AccountInfoDouble(ACCOUNT_PROFIT))+",\"closed_pl_today\":"+N(realized)+",\"free_margin\":"+N(AccountInfoDouble(ACCOUNT_MARGIN_FREE))+",\"used_margin\":"+N(AccountInfoDouble(ACCOUNT_MARGIN))+",\"currency\":"+Q(AccountInfoString(ACCOUNT_CURRENCY))+"},\"positions\":"+PositionData()+",\"deals\":"+deals+",\"results\":"+results+"}";
 string reply;int code=Post("/api/public/mt5/exchange",body,reply);
 if(code!=200){operating_state="stopped";PrintFormat("SLYK exchange failed (%d). New execution is disabled.",code);return;}
 for(int i=0;i<ArraySize(pending_files);i++)WriteJournal(pending_files[i]+".acked","acknowledged");
 string lines[];int n=StringSplit(reply,'\n',lines);if(n<2 || lines[0]!="SLYK1"){operating_state="stopped";return;}
 string control[];if(StringSplit(lines[1],'|',control)!=3){operating_state="stopped";return;}
 enabled=control[1]=="active" && control[2]=="1" && AllowExecution && TradeAllowed() && Mode()=="demo";
 operating_state=enabled?"active":control[1]=="paused"?"paused":"stopped";
 for(int i=2;i<n;i++)if(StringFind(lines[i],"CMD|")==0)Execute(lines[i]);
 // Autonomous trailing remains disabled until a separately verified per-position permit is implemented.
}
