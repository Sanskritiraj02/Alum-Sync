import HomeFeed from "./HomeFeed";
import HomeRightBar from "./HomeRightBar";

const Home = () => {
  return (
    <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4 lg:gap-6 px-3 sm:px-6 pt-4 lg:pt-6 pb-8 lg:pb-0 lg:h-[calc(100dvh-70px)]">
      {/* Activity Feed */}
      <main className="min-w-0 lg:h-full lg:overflow-y-auto no-scrollbar lg:pb-10">
        <HomeFeed />
      </main>

      {/* Right Discovery Bar — stacked below feed on mobile/tablet, sticky sidebar on desktop */}
      <aside className="min-w-0 lg:h-full lg:sticky lg:top-0 lg:overflow-y-auto no-scrollbar pb-6">
        <HomeRightBar />
      </aside>
    </div>
  );
};

export default Home;
