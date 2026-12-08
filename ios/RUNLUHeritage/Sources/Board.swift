import SwiftUI

struct GameBoard: View {
    let game: Game
    let definition: BoardDefinition
    let state: Position
    let selected: Int?
    let targets: Set<Int>
    let hints: Set<Int>
    let coordinateLabels: Bool
    let text: (String) -> String
    let action: ((Int) -> Void)?
    @State private var focus = 0

    var body: some View {
        Canvas { context, size in
            func point(_ index: Int) -> CGPoint {
                let p = definition.points[index]
                return CGPoint(x: p[0] / definition.width * size.width, y: p[1] / definition.height * size.height)
            }
            let scale = size.width / definition.width
            func disc(_ index: Int, radius: CGFloat) -> Path {
                let position = point(index)
                let r = radius * scale
                return Path(ellipseIn: CGRect(x: position.x - r, y: position.y - r, width: 2*r, height: 2*r))
            }
            if game == .herd {
                let pen = [14, 25, 28, 27]
                var shape = Path()
                shape.move(to: point(pen[0]))
                for i in pen.dropFirst() { shape.addLine(to: point(i)) }
                shape.closeSubpath()
                context.fill(shape, with: .color(Color(red: 0.76, green: 0.62, blue: 0.38)))
            }
            var lines = Path()
            for edge in definition.edges {
                lines.move(to: point(edge[0]))
                lines.addLine(to: point(edge[1]))
            }
            context.stroke(lines, with: .color(.brown), lineWidth: game == .gomoku ? 0.9 : 2)
            if game == .gomoku {
                for i in [48, 56, 112, 168, 176] {
                    context.fill(disc(i, radius: 2.5), with: .color(.brown))
                }
                if coordinateLabels {
                    for i in 0..<15 {
                        let x = point(i).x
                        let y = point(i * 15).y
                        let letter = String(UnicodeScalar(65 + i)!)
                        context.draw(Text(letter).font(.system(size: 8)).foregroundStyle(.brown), at: CGPoint(x: x, y: 10*scale))
                        context.draw(Text(String(i + 1)).font(.system(size: 8)).foregroundStyle(.brown), at: CGPoint(x: 9*scale, y: y))
                    }
                }
            }
            if game == .herd {
                context.stroke(disc(28, radius: 12), with: .color(.red), style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
            }
            for (index, piece) in state.board.enumerated() {
                let r: CGFloat = game == .gomoku ? 8.7 : game == .block ? 23 : 16
                if piece != 0 {
                    let color: Color = game == .gomoku ? (piece == 1 ? .black : .white) : (piece == 1 ? .blue : .red)
                    let mark = disc(index, radius: r)
                    context.fill(mark, with: .color(color))
                    context.stroke(mark, with: .color(state.win.contains(index) ? .green : .brown), lineWidth: state.win.contains(index) ? 3 : 1)
                } else if targets.contains(index) || hints.contains(index) || game != .gomoku {
                    let marker = targets.contains(index) || hints.contains(index)
                    context.fill(disc(index, radius: marker ? 5 : 2), with: .color(marker ? .green : .brown))
                }
                if index == selected { context.stroke(disc(index, radius: r + 2), with: .color(.orange), lineWidth: 3) }
                if index == state.last { context.fill(disc(index, radius: 2.8), with: .color(.orange)) }
            }
        }
        .background(Color(red: 0.89, green: 0.77, blue: 0.58), in: RoundedRectangle(cornerRadius: 12))
        .aspectRatio(definition.width / definition.height, contentMode: .fit)
        .overlay {
            GeometryReader { geometry in
                Color.clear.contentShape(Rectangle()).gesture(
                    SpatialTapGesture().onEnded { value in
                        let x = value.location.x / geometry.size.width * definition.width
                        let y = value.location.y / geometry.size.height * definition.height
                        if game == .gomoku {
                            let col = Int(((x - 20) / 20).rounded())
                            let row = Int(((y - 20) / 20).rounded())
                            if (0..<15).contains(col), (0..<15).contains(row) { action?(row * 15 + col) }
                        } else {
                            let distance: (Int) -> Double = { i in
                                let p = definition.points[i]
                                return hypot(p[0] - x, p[1] - y)
                            }
                            if let closest = definition.points.indices.min(by: { distance($0) < distance($1) }), distance(closest) <= 25 {
                                action?(closest)
                            }
                        }
                    }
                )
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(text("board"))
        .accessibilityIdentifier("game-board")
        .accessibilityValue(accessibilityValue)
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: focus = min(focus + 1, state.board.count - 1)
            case .decrement: focus = max(0, focus - 1)
            @unknown default: break
            }
        }
        .accessibilityAction(named: Text(text("select"))) { action?(focus) }
    }

    private var accessibilityValue: String {
        let safe = min(focus, state.board.count - 1)
        let cell = state.board[safe]
        let name = game == .gomoku ? String(UnicodeScalar(65 + safe % 15)!) + String(safe / 15 + 1) : String(safe + 1)
        if cell == 0 { return name + " · " + text("empty") }
        return name + " · " + text(game == .gomoku ? (cell == 1 ? "black" : "white") : (cell == 1 ? "blue" : "red"))
    }
}
