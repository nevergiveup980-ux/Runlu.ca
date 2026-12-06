import Foundation
import XCTest
@testable import RUNLUHeritage

final class NativeTests: XCTestCase {
    func testBundledRulesAIAndLessons() async throws {
        let engine = Engine()
        let catalog = try await engine.catalog()
        XCTAssertEqual(Game.allCases.compactMap { catalog.games[$0.rawValue]?.lessons.count }, [2, 8, 6])
        for game in Game.allCases {
            let definition = try XCTUnwrap(catalog.games[game.rawValue])
            let match = Match(game: game, computer: true)
            let opening = try await engine.position(match)
            XCTAssertEqual(definition.points.count, opening.board.count)
            for level in 1...3 {
                var candidate = match
                candidate.level = level
                let response = try await engine.ai(candidate)
                let move = try XCTUnwrap(response)
                XCTAssertTrue(opening.legal.contains(move))
                let next = try await engine.apply(move, to: candidate)
                XCTAssertEqual(next.last, move.last)
            }
            XCTAssertEqual(definition.title.count, 4)
            for index in definition.lessons.indices {
                let lesson = definition.lessons[index]
                XCTAssertEqual(lesson.prompt.count, 4)
                XCTAssertTrue(lesson.title.allSatisfy { !$0.isEmpty })
                let exercise = try await engine.lesson(game, index: index)
                let response = try XCTUnwrap(exercise.hints.first)
                let passed = try await engine.lesson(game, index: index, move: response)
                XCTAssertTrue(passed.correct)
            }
        }
        let relief = try await engine.lesson(.herd, index: 4)
        XCTAssertEqual(relief.snapshot.phase, "relief")
        XCTAssertEqual(relief.snapshot.actor, 2)
        let returned = try await engine.lesson(.herd, index: 6, move: [0, 6])
        XCTAssertTrue(returned.correct)
        XCTAssertEqual(returned.snapshot.board.filter { $0 == 1 }.count, 3)
        XCTAssertEqual(returned.snapshot.chaser, 0)
        XCTAssertNotNil(Bundle.main.url(forResource: "PrivacyInfo", withExtension: "xcprivacy"))
    }

    func testComebackAndGomokuWins() async throws {
        let engine = Engine()
        let catalog = try await engine.catalog()
        var recorded = Match(game: .herd)
        XCTAssertEqual(catalog.comeback.count, 99)
        for (i, move) in catalog.comeback.enumerated() {
            let next = try await engine.apply(move, to: recorded)
            recorded.moves.append(move)
            if i < 98 { XCTAssertNil(next.result) }
            if i == 49 { XCTAssertEqual(next.board.filter { $0 == 1 }.count, 1) }
            if i == 50 { XCTAssertEqual(next.board.filter { $0 == 1 }.count, 3) }
            if i == 66 { XCTAssertEqual(next.chaser, 1) }
        }
        let won = try await engine.position(recorded)
        XCTAssertEqual(won.result, 1)
        XCTAssertEqual(won.board[28], 2)

        let gomoku = Match(game: .gomoku, moves: [[0],[15],[1],[17],[2],[19],[3],[21],[4]])
        let five = try await engine.position(gomoku)
        XCTAssertEqual(five.result, 1)
        XCTAssertEqual(Set(five.win), Set(0...4))
    }

    @MainActor
    func testNativeStorePersistenceFavoritesStatsAndReplay() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = directory.appendingPathComponent("archive.json")
        let store = Store(storageURL: storage)
        XCTAssertFalse(store.archive.sound)
        await store.loadCatalog()
        XCTAssertNotNil(store.catalog)
        store.open(.gomoku)
        try await settle(store)
        for locale in Language.allCases {
            store.updateSetting(\.language, locale)
            XCTAssertFalse(store.text("thinking").isEmpty)
            XCTAssertEqual(store.position?.board.count, 225)
        }
        for move in [0,15,1,17,2,19,3,21,4] {
            store.place([move])
            try await settle(store)
        }
        XCTAssertEqual(store.archive.records.compactMap(\.result), [1])
        store.favorite()
        XCTAssertTrue(store.archive.records.first?.favorite == true)
        store.startLesson(0)
        try await settle(store)
        store.place([112])
        try await settle(store)
        XCTAssertEqual(store.archive.completedLessons["gomoku"], Set([0]))
        store.exitLesson()
        XCTAssertEqual(store.position?.result, 1)
        XCTAssertEqual(store.match?.moves.count, 9)

        let restarted = Store(storageURL: storage)
        restarted.open(.gomoku)
        try await settle(restarted)
        XCTAssertEqual(restarted.language, .es)
        XCTAssertEqual(restarted.match?.moves.count, 9)
        XCTAssertEqual(restarted.archive.completedLessons["gomoku"], Set([0]))
        let favorite = try XCTUnwrap(restarted.archive.records.first)
        XCTAssertTrue(favorite.favorite)
        restarted.showReplay(favorite, at: 0)
        try await settle(restarted)
        XCTAssertEqual(restarted.position?.board.filter { $0 != 0 }.count, 0)
        restarted.changeReplay(1)
        try await settle(restarted)
        XCTAssertEqual(restarted.position?.last, 0)
        restarted.showReplay(favorite, at: 9)
        try await settle(restarted)
        XCTAssertEqual(restarted.position?.result, 1)
        restarted.wipe()
        XCTAssertFalse(FileManager.default.fileExists(atPath: storage.path))
    }

    @MainActor
    private func settle(_ store: Store) async throws {
        let end = ContinuousClock.now + .seconds(10)
        while store.busy && ContinuousClock.now < end {
            try await Task.sleep(for: .milliseconds(20))
        }
        XCTAssertFalse(store.busy, "Native request did not finish")
        XCTAssertNil(store.notice)
    }
}
