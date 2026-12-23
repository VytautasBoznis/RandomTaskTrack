import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { createHolding, createTrade, deleteHolding, deleteTrade } from '../api';
import { money, shortDate, todayIso } from '../format';
import { useBusy } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import { FormSheet } from '../ui/Sheet';
import { TradeSides } from '../types';
import type { Account, Currency, Position, Trade, TradeSide } from '../types';
import type { AssetDetailProps } from './FinanceAssets';

export function PositionDetail({
  item: position,
  overview,
  onChanged,
  onDeleted,
  fail,
}: AssetDetailProps<Position>) {
  const { busy, run } = useBusy(fail);
  const [trading, setTrading] = useState(false);

  const account = overview.accounts.find((a) => a.id === position.accountId);

  async function onDelete() {
    if (await confirmFirst(`Delete ${position.symbol}? Its trades and dividends go with it.`)) {
      run('delete', async () => {
        await deleteHolding(position.id);
        await onDeleted();
      });
    }
  }

  async function onDeleteTrade(trade: Trade) {
    if (await confirmFirst('Delete this trade? The position is recalculated from what is left.')) {
      run(trade.id, async () => {
        await deleteTrade(trade.id);
        await onChanged();
      });
    }
  }

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>
          {position.symbol} {account && <span className="badge">{account.name}</span>}
        </h2>
        {position.name !== null && <p className="muted">{position.name}</p>}
        <p className="figure">
          {position.marketValueBase === null
            ? 'No price yet'
            : money(position.marketValueBase, overview.baseCurrency)}
        </p>

        <div className="actions">
          <button type="button" onClick={() => setTrading(true)}>
            <Plus /> Add trade
          </button>
          <button type="button" className="danger" disabled={busy !== null} onClick={onDelete}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      <dl className="facts">
        <div>
          <dt>Shares</dt>
          <dd>{position.quantity.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Cost</dt>
          <dd>{money(position.costBasis, position.currency)}</dd>
        </div>
        {position.lastPrice !== null && (
          <div>
            <dt>Price each</dt>
            <dd>{money(position.lastPrice, position.currency)}</dd>
          </div>
        )}
      </dl>

      <section className="block">
        <h3>Trades</h3>

        {position.trades.length === 0 ? (
          <p className="empty">None. The position is zero until you add one.</p>
        ) : (
          <ul className="rows">
            {position.trades.map((trade) => (
              <li key={trade.id}>
                <span className="grow">
                  {trade.side === TradeSides.Buy ? 'Bought' : 'Sold'} {trade.quantity.toLocaleString()}
                  <small>
                    At {money(trade.price, position.currency)}
                    {trade.fee > 0 && `, fee ${money(trade.fee, position.currency)}`}
                  </small>
                </span>
                <span className="muted">{shortDate(trade.tradedOn)}</span>
                <button
                  type="button"
                  className="ghost icon"
                  aria-label="Delete trade"
                  title="Delete trade"
                  disabled={busy !== null}
                  onClick={() => onDeleteTrade(trade)}
                >
                  <Trash2 />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {trading && (
        <TradeForm
          holdingId={position.id}
          onSaved={async () => {
            setTrading(false);
            await onChanged();
          }}
          onCancel={() => setTrading(false)}
        />
      )}
    </article>
  );
}

export function HoldingForm({
  accounts,
  currencies,
  onSaved,
  onCancel,
}: {
  accounts: Account[];
  currencies: Currency[];
  onSaved: (id: string) => void;
  onCancel: () => void;
}) {
  const [accountId, setAccountId] = useState(accounts[0].id);
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('USD');

  async function submit() {
    const { holding } = await createHolding({ accountId, symbol, name: name === '' ? null : name, currency });

    onSaved(holding.id);
  }

  return (
    <FormSheet title="New holding" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Held in
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Symbol
          <input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            required
            maxLength={40}
            placeholder="AAPL"
          />
        </label>

        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
        </label>

        <label>
          Quoted in
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </label>
      </div>

    </FormSheet>
  );
}

function TradeForm({
  holdingId,
  onSaved,
  onCancel,
}: {
  holdingId: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [side, setSide] = useState<TradeSide>(TradeSides.Buy);
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [fee, setFee] = useState('');
  const [tradedOn, setTradedOn] = useState(todayIso());

  async function submit() {
    await createTrade({
      holdingId,
      side,
      quantity: Number(quantity),
      price: Number(price),
      fee: fee === '' ? null : Number(fee),
      tradedOn,
      note: null,
    });

    onSaved();
  }

  return (
    <FormSheet title="New trade" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Side
          <select value={side} onChange={(e) => setSide(Number(e.target.value) as TradeSide)}>
            <option value={1}>Buy</option>
            <option value={2}>Sell</option>
          </select>
        </label>

        <label>
          Shares
          <input
            type="number"
            step="0.000001"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </label>

        <label>
          Price each
          <input
            type="number"
            step="0.0001"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </label>
      </div>

      <div className="row">
        <label>
          Fee
          <input type="number" step="0.01" min="0" value={fee} onChange={(e) => setFee(e.target.value)} />
        </label>

        <label>
          Traded on
          <input type="date" value={tradedOn} onChange={(e) => setTradedOn(e.target.value)} required />
        </label>
      </div>

    </FormSheet>
  );
}
