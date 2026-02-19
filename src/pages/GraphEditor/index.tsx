import { useState, useRef, useEffect, MouseEvent } from "react";
import { Switch, Modal, Input, message, Button, Col, Row } from "antd";
import { SettingOutlined } from "@ant-design/icons";
import { GraphContainer, ControlPanel, Canvas, Node, EdgeLabel, ContextMenuContainer, ContextMenuItem, StyledButton, StyledModalContent } from "./styles";
import { useTranslation } from "react-i18next";

interface GraphNode {
    id: string;
    x: number;
    y: number;
    label: string;
    color: string;
}

interface GraphEdge {
    id: string;
    source: string;
    target: string;
    weight: string;
    isDirected: boolean;
}

const COLORS = ["#2e186a", "#1890ff", "#52c41a", "#faad14", "#f5222d", "#722ed1", "#eb2f96", "#13c2c2"];

const GraphEditor = () => {
    const { t } = useTranslation();
    const [nodes, setNodes] = useState<GraphNode[]>([]);
    const [edges, setEdges] = useState<GraphEdge[]>([]);

    // Modes
    const [mode, setMode] = useState<'creation' | 'editing'>('creation');
    const [isDirected, setIsDirected] = useState(false);
    const [showGrid, setShowGrid] = useState(false);

    // Interaction State
    const [selectedNode, setSelectedNode] = useState<string | null>(null);
    const [draggingNode, setDraggingNode] = useState<string | null>(null);

    // Modals & Inputs
    const [isEdgeModalVisible, setIsEdgeModalVisible] = useState(false);
    const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
    const [edgeWeight, setEdgeWeight] = useState("");
    const [pendingConnection, setPendingConnection] = useState<{ source: string; target: string } | null>(null);

    // Context Menu & Edit Modal
    const [contextMenu, setContextMenu] = useState<{ visible: boolean; x: number; y: number; nodeId: string | null }>({
        visible: false,
        x: 0,
        y: 0,
        nodeId: null,
    });
    const [isEditNodeModalVisible, setIsEditNodeModalVisible] = useState(false);
    const [editNodeData, setEditNodeData] = useState({ name: "", color: "#000000" });

    const canvasRef = useRef<HTMLDivElement>(null);

    // Close Context Menu on click elsewhere
    useEffect(() => {
        const handleClick = () => setContextMenu({ ...contextMenu, visible: false });
        document.addEventListener("click", handleClick);
        return () => document.removeEventListener("click", handleClick);
    }, [contextMenu]);

    const getRandomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

    const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (mode === 'editing') return;

        // This check is crucial: ensure we are clicking specifically on the canvas/svg, not bubbling up from a node
        // However, standard bubbling means e.target would be the node. 
        // We rely on stopPropagation in the Node's onClick to prevent reaching here.

        if (!canvasRef.current) return;

        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const newNode: GraphNode = {
            id: `node-${Date.now()}`,
            x,
            y,
            label: `${nodes.length + 1}`,
            color: getRandomColor(),
        };

        setNodes([...nodes, newNode]);
        setSelectedNode(null);
    };

    const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
        e.stopPropagation(); // Stop drag start from hitting canvas
        if (mode === 'editing') {
            if (e.button === 0) {
                setDraggingNode(nodeId);
            }
        }
    };

    const handleNodeClick = (e: React.MouseEvent, nodeId: string) => {
        e.stopPropagation(); // Prevent canvas click (creation)

        if (mode === 'creation') {
            if (!selectedNode) {
                setSelectedNode(nodeId);
                message.info(t("Seleccione otro nodo para conectar"));
            } else {
                if (selectedNode === nodeId) {
                    // Self-loop creation
                    setPendingConnection({ source: selectedNode, target: nodeId });
                    setIsEdgeModalVisible(true);
                    return;
                }

                // Check for existing connection
                const exists = edges.some(
                    (edge) =>
                        (edge.source === selectedNode && edge.target === nodeId) ||
                        (!isDirected && edge.source === nodeId && edge.target === selectedNode)
                );

                if (exists) {
                    message.warning(t("Ya existe una conexión entre estos nodos"));
                    setSelectedNode(null);
                    return;
                }

                setPendingConnection({ source: selectedNode, target: nodeId });
                setIsEdgeModalVisible(true);
            }
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (mode === 'editing' && draggingNode && canvasRef.current) {
            const rect = canvasRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            setNodes(nodes.map(n => n.id === draggingNode ? { ...n, x, y } : n));
        }
    };

    const handleMouseUp = () => {
        setDraggingNode(null);
    };

    const handleNodeContextMenu = (e: React.MouseEvent, nodeId: string) => {
        e.preventDefault();
        e.stopPropagation();
        if (mode === 'editing') {
            setContextMenu({
                visible: true,
                x: e.clientX,
                y: e.clientY,
                nodeId,
            });
        }
    };

    const handleCreateEdge = () => {
        if (pendingConnection) {
            const newEdge: GraphEdge = {
                id: `edge-${Date.now()}`,
                source: pendingConnection.source,
                target: pendingConnection.target,
                weight: edgeWeight,
                isDirected,
            };

            // If undirected, we treat it as one edge. 
            // If directed, we just add this edge.
            // Requirement logic: "al hacer cambio de grafo no dirigido a dirigigdo automaticamente se deben crear 2 rutas".
            // But when created in Directed mode, it's just one route A->B unless user creates B->A.
            // The requirement specifically mentions "cambio". So creation remains standard.

            setEdges([...edges, newEdge]);
            setSelectedNode(null);
            setPendingConnection(null);
            setEdgeWeight("");
            setIsEdgeModalVisible(false);
            message.success(t("Conexión creada"));
        }
    };

    const openEditModal = () => {
        if (contextMenu.nodeId) {
            const node = nodes.find(n => n.id === contextMenu.nodeId);
            if (node) {
                setEditNodeData({ name: node.label, color: node.color });
                setIsEditNodeModalVisible(true);
                setContextMenu({ ...contextMenu, visible: false });
            }
        }
    };

    const handleSaveNodeEdit = () => {
        if (contextMenu.nodeId) {
            setNodes(nodes.map(n => n.id === contextMenu.nodeId ? { ...n, label: editNodeData.name, color: editNodeData.color } : n));
            setIsEditNodeModalVisible(false);
        }
    };

    const toggleDirected = (checked: boolean) => {
        if (checked && !isDirected) {
            // Undirected -> Directed
            Modal.confirm({
                title: t("Cambiar a Dirigido"),
                content: t("Al cambiar a dirigido, se crearán rutas dobles (A->B y B->A) para mantener las conexiones existentes. ¿Desea continuar?"),
                onOk: () => {
                    const newEdges = [...edges];
                    // "creates 2 routes between each node... with the same weight"
                    // Existing edges are A-B (stored as source-target but implied bidirectional).
                    // We need to ensure for every A-B, there is a B-A.
                    // Since existing edges are chemically "Undirected", we treat "source" and "target" as endpoints.

                    const addedEdges: GraphEdge[] = [];
                    edges.forEach(edge => {
                        // Current edge becomes A->B Directed
                        edge.isDirected = true;

                        // Create B->A Directed
                        const newId = `edge-${Date.now()}-${Math.random()}`;
                        addedEdges.push({
                            id: newId,
                            source: edge.target,
                            target: edge.source,
                            weight: edge.weight,
                            isDirected: true
                        });
                    });

                    setEdges([...newEdges, ...addedEdges]);
                    setIsDirected(true);
                }
            });
        } else if (!checked && isDirected) {
            // Directed -> Undirected
            Modal.confirm({
                title: t("Cambiar a No Dirigido"),
                content: t("Al cambiar a no dirigido, las conexiones duplicadas (A->B y B->A) se fusionarán. ¿Desea continuar?"),
                onOk: () => {
                    const uniqueEdges: GraphEdge[] = [];
                    edges.forEach(edge => {
                        const reverseExists = uniqueEdges.find(e =>
                            (e.source === edge.target && e.target === edge.source) ||
                            (e.source === edge.source && e.target === edge.target)
                        );
                        if (!reverseExists) {
                            uniqueEdges.push({ ...edge, isDirected: false });
                        }
                    });
                    setEdges(uniqueEdges);
                    setIsDirected(false);
                }
            });
        }
    };

    const getEdgeGeometry = (edge: GraphEdge) => {
        const sourceNode = nodes.find((n) => n.id === edge.source);
        const targetNode = nodes.find((n) => n.id === edge.target);

        if (!sourceNode || !targetNode) return null;

        if (sourceNode.id === targetNode.id) {
            const { x, y } = sourceNode;
            const loopPath = `M ${x - 20},${y - 20} C ${x - 50},${y - 80} ${x + 50},${y - 80} ${x + 20},${y - 20}`;
            return {
                path: loopPath,
                labelX: x,
                labelY: y - 80,
                isLoop: true
            };
        }

        const isBidirectional = isDirected && edges.some(e => e.source === edge.target && e.target === edge.source);
        const dx = targetNode.x - sourceNode.x;
        const dy = targetNode.y - sourceNode.y;
        const angle = Math.atan2(dy, dx);
        const radius = 25;

        const startX = sourceNode.x + Math.cos(angle) * radius;
        const startY = sourceNode.y + Math.sin(angle) * radius;
        const endX = targetNode.x - Math.cos(angle) * radius;
        const endY = targetNode.y - Math.sin(angle) * radius;

        if (isBidirectional) {
            const midX = (sourceNode.x + targetNode.x) / 2;
            const midY = (sourceNode.y + targetNode.y) / 2;
            const offset = 40;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const normX = -dy / dist;
            const normY = dx / dist;
            const ctrlX = midX + normX * offset;
            const ctrlY = midY + normY * offset;

            return {
                path: `M ${startX},${startY} Q ${ctrlX},${ctrlY} ${endX},${endY}`,
                labelX: 0.25 * startX + 0.5 * ctrlX + 0.25 * endX,
                labelY: 0.25 * startY + 0.5 * ctrlY + 0.25 * endY,
                isLoop: false
            };
        }

        return {
            path: `M ${startX},${startY} L ${endX},${endY}`,
            labelX: (startX + endX) / 2,
            labelY: (startY + endY) / 2 - 10,
            isLoop: false
        };
    };

    return (
        <GraphContainer>
            <ControlPanel>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>{t("Modo")}:</span>
                    <Switch
                        checkedChildren={t("Edición")}
                        unCheckedChildren={t("Creación")}
                        checked={mode === 'editing'}
                        onChange={(checked) => setMode(checked ? 'editing' : 'creation')}
                    />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>{isDirected ? t("Dirigido") : t("No Dirigido")}:</span>
                    <Switch checked={isDirected} onChange={toggleDirected} />
                </div>
                <Button icon={<SettingOutlined />} onClick={() => setIsSettingsModalVisible(true)} />
            </ControlPanel>

            <Canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                mode={mode}
                showGrid={showGrid}
            >
                <svg style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
                    {edges.map(edge => {
                        const geom = getEdgeGeometry(edge);
                        if (!geom) return null;
                        return (
                            <g key={edge.id}>
                                <path
                                    d={geom.path}
                                    stroke="#2e186a"
                                    strokeWidth="2"
                                    fill="none"
                                    markerEnd={edge.isDirected || isDirected ? `url(#arrowhead-${edge.id})` : undefined}
                                />
                                {(edge.isDirected || isDirected) && (
                                    <marker id={`arrowhead-${edge.id}`} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                                        <polygon points="0 0, 10 3.5, 0 7" fill="#2e186a" />
                                    </marker>
                                )}
                            </g>
                        );
                    })}
                </svg>

                {edges.map(edge => {
                    const geom = getEdgeGeometry(edge);
                    if (!geom) return null;
                    return <EdgeLabel key={`label-${edge.id}`} x={geom.labelX} y={geom.labelY}>{edge.weight}</EdgeLabel>;
                })}

                {nodes.map((node) => (
                    <Node
                        key={node.id}
                        x={node.x}
                        y={node.y}
                        color={node.color}
                        isSelected={selectedNode === node.id}
                        onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                        onClick={(e) => handleNodeClick(e, node.id)}
                        onContextMenu={(e) => handleNodeContextMenu(e, node.id)}
                    >
                        {node.label}
                    </Node>
                ))}
            </Canvas>

            {contextMenu.visible && (
                <ContextMenuContainer x={contextMenu.x} y={contextMenu.y} onClick={(e) => e.stopPropagation()}>
                    <ContextMenuItem onClick={openEditModal}>
                        {t("Editar Nodo")}
                    </ContextMenuItem>
                </ContextMenuContainer>
            )}

            <Modal
                title={t("Crear Conexión")}
                open={isEdgeModalVisible}
                onOk={handleCreateEdge}
                onCancel={() => {
                    setIsEdgeModalVisible(false);
                    setPendingConnection(null);
                    setSelectedNode(null);
                }}
            >
                <StyledModalContent>
                    <label>{t("Ingrese el peso o etiqueta:")}</label>
                    <Input value={edgeWeight} onChange={(e) => setEdgeWeight(e.target.value)} onPressEnter={handleCreateEdge} autoFocus />
                </StyledModalContent>
            </Modal>

            <Modal
                title={t("Configuración")}
                open={isSettingsModalVisible}
                onOk={() => setIsSettingsModalVisible(false)}
                onCancel={() => setIsSettingsModalVisible(false)}
                footer={null}
            >
                <StyledModalContent>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{t("Mostrar Cuadrícula")}</span>
                        <Switch checked={showGrid} onChange={setShowGrid} />
                    </div>
                </StyledModalContent>
            </Modal>

            <Modal
                title={t("Editar Nodo")}
                open={isEditNodeModalVisible}
                onOk={handleSaveNodeEdit}
                onCancel={() => setIsEditNodeModalVisible(false)}
            >
                <StyledModalContent>
                    <Row gutter={[16, 16]}>
                        <Col span={24}>
                            <label>{t("Nombre del Nodo")}:</label>
                            <Input
                                value={editNodeData.name}
                                onChange={(e) => setEditNodeData({ ...editNodeData, name: e.target.value })}
                                onPressEnter={handleSaveNodeEdit}
                                autoFocus
                            />
                        </Col>
                        <Col span={24}>
                            <label>{t("Color")}:</label>
                            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <input
                                    type="color"
                                    value={editNodeData.color}
                                    onChange={(e) => setEditNodeData({ ...editNodeData, color: e.target.value })}
                                    style={{ width: '50px', height: '40px', cursor: 'pointer', border: 'none' }}
                                    className="custom-color-input"
                                />
                                <span style={{ fontFamily: 'monospace' }}>{editNodeData.color}</span>
                            </div>
                        </Col>
                    </Row>
                </StyledModalContent>
            </Modal>
        </GraphContainer>
    );
};

export default GraphEditor;
