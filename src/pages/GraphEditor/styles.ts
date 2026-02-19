import styled from "styled-components";
import { Button } from "antd";

export const GraphContainer = styled.div`
  padding: 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 80vh;
`;

export const ControlPanel = styled.div`
  margin-bottom: 2rem;
  display: flex;
  gap: 2rem;
  align-items: center;
  background: #f0f2f5;
  padding: 1rem 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
`;

export const Canvas = styled.div<{ mode: 'creation' | 'editing'; showGrid: boolean }>`
  width: 100%;
  max-width: 1000px;
  height: 600px;
  background-color: white;
  background-image: ${({ showGrid }) =>
    showGrid
      ? "radial-gradient(#ccc 1px, transparent 1px)"
      : "none"};
  background-size: 20px 20px;
  border-radius: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  position: relative;
  overflow: hidden;
  cursor: ${({ mode }) => (mode === 'creation' ? "crosshair" : "default")};
  border: 2px solid ${({ mode }) => (mode === 'editing' ? "#1890ff" : "#e8e8e8")};
  transition: border-color 0.3s;
`;

export const Node = styled.div<{ x: number; y: number; isSelected: boolean; color: string }>`
  position: absolute;
  left: ${({ x }) => x}px;
  top: ${({ y }) => y}px;
  transform: translate(-50%, -50%);
  width: 50px;
  height: 50px;
  background: ${({ isSelected }) => (isSelected ? "#e6f7ff" : "white")};
  border: 2px solid ${({ isSelected, color }) => (isSelected ? "#1890ff" : color)};
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-weight: bold;
  color: ${({ color }) => color};
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  z-index: 2;
  transition: box-shadow 0.2s, transform 0.2s;
  user-select: none;

  &:hover {
    transform: translate(-50%, -50%) scale(1.1);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }
`;

export const ContextMenuContainer = styled.div<{ x: number; y: number }>`
  position: fixed;
  left: ${({ x }) => x}px;
  top: ${({ y }) => y}px;
  background: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  border-radius: 4px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  padding: 4px 0;
  min-width: 120px;
`;

export const ContextMenuItem = styled.div`
  padding: 8px 16px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.2s;

  &:hover {
    background: #f5f5f5;
    color: #1890ff;
  }
`;

export const EdgeLabel = styled.div<{ x: number; y: number }>`
  position: absolute;
  left: ${({ x }) => x}px;
  top: ${({ y }) => y}px;
  transform: translate(-50%, -50%);
  background: white;
  padding: 4px 8px;
  border-radius: 12px;
  border: 1px solid #1890ff;
  font-size: 12px;
  font-weight: bold;
  color: #1890ff;
  pointer-events: none;
  z-index: 10;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  transition: all 0.2s;
`;

export const StyledModalContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  
  label {
    font-weight: 600;
    color: #2e186a;
  }
`;

export const StyledButton = styled(Button)`
  border-radius: 6px;
`;
