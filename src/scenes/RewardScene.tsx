import { useGame } from '../store/gameStore';
import CardView from '../components/Card';

export default function RewardScene() {
  const { rewardCards, rewardRelic, yuanGain, chooseReward } = useGame();
  return (
    <div className="scene reward-scene">
      <h2 className="scene-title">战斗胜利 · 论功行赏</h2>
      <p className="reward-yuan">获得元石 +{yuanGain}</p>
      {rewardRelic && (
        <div className="reward-relic">
          <div className="relic-card">
            <strong>{rewardRelic.name}</strong>
            <p>{rewardRelic.desc}</p>
          </div>
        </div>
      )}
      <p className="reward-tip">选择一枚蛊虫纳入牌组（或跳过）：</p>
      <div className="reward-cards">
        {rewardCards.map((c) => (
          <CardView key={c.id} card={c} onClick={() => chooseReward(c)} />
        ))}
      </div>
      <button className="btn-skip" onClick={() => chooseReward(null)}>跳过奖励</button>
    </div>
  );
}
